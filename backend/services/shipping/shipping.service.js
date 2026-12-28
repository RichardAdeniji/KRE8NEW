/**
 * KRE8 Shipping service — quotes, addresses, physical orders (v1).
 * Flat delivery fee ₦5,000 (see manual.provider FLAT_DELIVERY_FEE_KOBO).
 * Print size is fixed per Drop by the seller; buyers only see it.
 * Physical total = drop.price + physicalPrice (frame) + delivery fee.
 * Physical is physical-only (no digital entitlement).
 * First successful digital OR physical sale closes the Drop (1-of-1).
 * Creator earns 90% of artwork (base + frame); delivery fee is not creator revenue.
 */

const { randomUUID } = require('crypto');
const { initiatePhysicalPayment } = require('./shipping.payment');
const { getQuoteProvider } = require('./providers');
const { FLAT_DELIVERY_FEE_KOBO } = require('./providers/manual.provider');
const { COMMISSION_RATE, triggerAutoPayout } = require('../entitlementService');

const QUOTE_TTL_MS = 30 * 60 * 1000;

const ORIGIN = {
  city: process.env.SHIPPING_ORIGIN_CITY || 'Abuja',
  state: process.env.SHIPPING_ORIGIN_STATE || 'FCT',
  country: 'NG',
  label: process.env.SHIPPING_ORIGIN_LABEL || 'KRE8 Fulfilment — Abuja',
};

const { claimSale, refundCharge, LOST_SALE_MESSAGE } = require('../saleClaim');

function parseSizeCodes(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) return parsed.map((s) => String(s).toUpperCase());
  } catch (e) {
    /* ignore */
  }
  return String(raw)
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

function orderNumber() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const r = randomUUID().slice(0, 6).toUpperCase();
  return `KRE8-${y}${m}${day}-${r}`;
}

/** Close Drop after first paid sale (digital or physical). */
async function markDropSold(prisma, dropId, reason) {
  if (!dropId) return;
  try {
    const result = await prisma.drop.updateMany({
      where: { id: dropId, status: 'live' },
      data: { status: 'closed' },
    });
    if (result.count > 0) {
      await prisma.dropEvent.create({
        data: {
          dropId,
          eventType: 'closed',
          metadata: JSON.stringify({ reason: reason || 'sold_out_1of1' }),
        },
      });
    }
  } catch (e) {
    console.error('markDropSold error:', e.message || e);
  }
}

async function dropHasSuccessfulSale(prisma, dropId) {
  const paidDigital = await prisma.dropPurchase.count({
    where: { dropId, paymentStatus: 'success' },
  });
  if (paidDigital > 0) return true;
  try {
    const paidPhysical = await prisma.physicalOrder.count({
      where: { dropId, paymentStatus: 'paid' },
    });
    if (paidPhysical > 0) return true;
  } catch (e) {
    /* physical tables may be missing in some environments */
  }
  return false;
}

/**
 * Credit creator wallet for a paid physical order (90% of artwork only).
 * Delivery fee stays with platform / fulfilment — not paid out to creator.
 */
async function creditCreatorForPhysicalOrder(prisma, order) {
  if (!order || !order.dropId) return { success: false, reason: 'no_order' };
  const listed = Math.max(0, Math.round(Number(order.artworkAmountKobo) || 0));
  if (listed <= 0) return { success: false, reason: 'zero_artwork' };

  const commissionAmount = Math.round(listed * COMMISSION_RATE);
  const creatorNet = Math.max(0, listed - commissionAmount);

  const drop = await prisma.drop.findUnique({
    where: { id: order.dropId },
    select: { creatorId: true, title: true },
  });
  if (!drop || !drop.creatorId) return { success: false, reason: 'no_creator' };

  // Idempotency: skip if we already recorded this physical payout credit event
  const already = await prisma.dropEvent.findFirst({
    where: {
      dropId: order.dropId,
      eventType: 'physical_purchased',
      metadata: { contains: order.id },
    },
  });
  if (already) {
    return { success: true, alreadyCredited: true, creatorNet: 0 };
  }

  if (creatorNet > 0) {
    await prisma.creatorBalance.upsert({
      where: { creatorId: drop.creatorId },
      create: {
        creatorId: drop.creatorId,
        pendingBalance: 0,
        availableBalance: creatorNet,
        paidBalance: 0,
      },
      update: {
        availableBalance: { increment: creatorNet },
      },
    });
  }

  await prisma.dropEvent.create({
    data: {
      dropId: order.dropId,
      eventType: 'physical_purchased',
      actorId: order.buyerId || null,
      metadata: JSON.stringify({
        physicalOrderId: order.id,
        orderNumber: order.orderNumber,
        artworkAmountKobo: listed,
        shippingFeeKobo: order.shippingFeeKobo,
        totalKobo: order.totalKobo,
        commissionAmount,
        creatorNet,
        commissionRate: COMMISSION_RATE,
      }),
    },
  });

  if (creatorNet > 0) {
    setImmediate(() => {
      triggerAutoPayout(prisma, drop.creatorId, creatorNet).catch((err) => {
        console.error('Physical sale auto-payout failed (non-blocking):', err);
      });
    });
  }

  return { success: true, creatorNet, commissionAmount, creatorId: drop.creatorId };
}

async function listActivePresets(prisma) {
  return prisma.shippingPackagePreset.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });
}

async function listAllPresets(prisma) {
  return prisma.shippingPackagePreset.findMany({ orderBy: { sortOrder: 'asc' } });
}

async function upsertPreset(prisma, data) {
  const code = String(data.code || '').toUpperCase();
  if (!code) return { success: false, error: 'code required', status: 400 };
  const preset = await prisma.shippingPackagePreset.upsert({
    where: { code },
    create: {
      id: randomUUID(),
      code,
      label: data.label || code,
      printWidthCm: data.printWidthCm != null ? Number(data.printWidthCm) : null,
      printHeightCm: data.printHeightCm != null ? Number(data.printHeightCm) : null,
      packageLengthCm: Number(data.packageLengthCm),
      packageWidthCm: Number(data.packageWidthCm),
      packageHeightCm: Number(data.packageHeightCm),
      packageWeightKg: Number(data.packageWeightKg),
      frameType: data.frameType || 'standard',
      isActive: data.isActive !== false,
      sortOrder: data.sortOrder != null ? Number(data.sortOrder) : 0,
      notes: data.notes || null,
    },
    update: {
      label: data.label,
      printWidthCm: data.printWidthCm != null ? Number(data.printWidthCm) : undefined,
      printHeightCm: data.printHeightCm != null ? Number(data.printHeightCm) : undefined,
      packageLengthCm: data.packageLengthCm != null ? Number(data.packageLengthCm) : undefined,
      packageWidthCm: data.packageWidthCm != null ? Number(data.packageWidthCm) : undefined,
      packageHeightCm: data.packageHeightCm != null ? Number(data.packageHeightCm) : undefined,
      packageWeightKg: data.packageWeightKg != null ? Number(data.packageWeightKg) : undefined,
      frameType: data.frameType,
      isActive: data.isActive,
      sortOrder: data.sortOrder != null ? Number(data.sortOrder) : undefined,
      notes: data.notes,
    },
  });
  return { success: true, preset };
}

async function listAddresses(prisma, userId) {
  return prisma.shippingAddress.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
  });
}

async function saveAddress(prisma, userId, body) {
  const fullName = String(body.fullName || '').trim();
  const phone = String(body.phone || '').trim();
  const state = String(body.state || '').trim();
  const city = String(body.city || '').trim();
  const street = String(body.street || '').trim();
  if (!fullName || !phone || !state || !city || !street) {
    return { success: false, error: 'fullName, phone, state, city, street required', status: 400 };
  }
  if (body.isDefault) {
    await prisma.shippingAddress.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  }
  if (body.id) {
    const existing = await prisma.shippingAddress.findFirst({ where: { id: body.id, userId } });
    if (!existing) return { success: false, error: 'Address not found', status: 404 };
    const address = await prisma.shippingAddress.update({
      where: { id: body.id },
      data: {
        fullName,
        phone,
        state,
        city,
        street,
        landmark: body.landmark || null,
        postalCode: body.postalCode || null,
        instructions: body.instructions || null,
        isDefault: !!body.isDefault,
      },
    });
    return { success: true, address };
  }
  const address = await prisma.shippingAddress.create({
    data: {
      id: randomUUID(),
      userId,
      fullName,
      phone,
      state,
      city,
      street,
      landmark: body.landmark || null,
      postalCode: body.postalCode || null,
      instructions: body.instructions || null,
      isDefault: !!body.isDefault,
    },
  });
  return { success: true, address };
}

async function requestQuotes(prisma, { userId, dropId, sizeCode, address }) {
  const drop = await prisma.drop.findUnique({ where: { id: dropId } });
  if (!drop || !drop.physicalEnabled) {
    return { success: false, error: 'This Drop does not offer physical delivery', status: 400 };
  }
  if (drop.status !== 'live') {
    return { success: false, error: 'This Drop is sold or no longer available', status: 400 };
  }
  if (await dropHasSuccessfulSale(prisma, dropId)) {
    return { success: false, error: 'This Drop is sold', status: 400 };
  }
  const sizes = parseSizeCodes(drop.physicalSizeCodes);
  const fixed = sizes[0] || 'A3';
  const code = fixed;
  if (sizeCode && String(sizeCode).toUpperCase() !== fixed) {
    return {
      success: false,
      error: `This Drop is only available as a framed ${fixed} print`,
      status: 400,
    };
  }
  const preset = await prisma.shippingPackagePreset.findFirst({
    where: { code, isActive: true },
  });
  if (!preset) {
    return { success: false, error: `No packaging preset for size ${code}`, status: 400 };
  }
  if (!address || !address.state || !address.city || !address.street) {
    return { success: false, error: 'Delivery address required for a quote', status: 400 };
  }
  const provider = getQuoteProvider();
  const rates = await provider.getRates({ address, packagePreset: preset });
  const flatFee = FLAT_DELIVERY_FEE_KOBO;
  const expiresAt = new Date(Date.now() + QUOTE_TTL_MS);
  const quotes = [];
  const services =
    rates.services && rates.services.length
      ? rates.services
      : [
          {
            serviceCode: 'manual_flat',
            serviceName: 'Flat delivery (Nigeria)',
            feeKobo: flatFee,
            currency: 'NGN',
            etaText: '3–7 business days',
            provider: 'MANUAL',
          },
        ];
  for (const s of services) {
    const q = await prisma.shippingQuote.create({
      data: {
        id: randomUUID(),
        userId,
        dropId,
        presetId: preset.id,
        provider: s.provider || rates.provider || 'MANUAL',
        serviceCode: s.serviceCode || 'manual_flat',
        serviceName: s.serviceName || 'Flat delivery (Nigeria)',
        feeKobo: flatFee,
        currency: s.currency || 'NGN',
        originSnapshot: JSON.stringify(ORIGIN),
        addressSnapshot: JSON.stringify(address),
        packageSnapshot: JSON.stringify({
          sizeCode: code,
          presetCode: preset.code,
          package: rates.package,
        }),
        expiresAt,
        rawResponse: JSON.stringify({ ...rates, forcedFlatFeeKobo: flatFee }),
        status: 'active',
      },
      include: { preset: true },
    });
    quotes.push({
      id: q.id,
      serviceCode: q.serviceCode,
      serviceName: q.serviceName,
      feeKobo: q.feeKobo,
      currency: q.currency,
      expiresAt: q.expiresAt,
      sizeCode: code,
      etaText: s.etaText || null,
      provider: q.provider,
    });
  }
  return {
    success: true,
    quotes,
    sizeCode: code,
    note: 'Flat ₦5,000 delivery fee nationwide.',
    drop: {
      id: drop.id,
      title: drop.title,
      physicalPrice: drop.physicalPrice,
      price: drop.price,
    },
  };
}

async function getActiveQuote(prisma, quoteId) {
  const q = await prisma.shippingQuote.findUnique({
    where: { id: quoteId },
    include: { preset: true },
  });
  if (!q || q.status !== 'active') return null;
  if (new Date(q.expiresAt) <= new Date()) return null;
  return q;
}

async function createPhysicalOrder(prisma, { buyerId, dropId, quoteId, includeDigital, idempotencyKey }) {
  const key = String(idempotencyKey || randomUUID());
  const existing = await prisma.physicalOrder.findUnique({ where: { idempotencyKey: key } });
  if (existing) return { success: true, order: existing, reused: true };

  const quote = await getActiveQuote(prisma, quoteId);
  if (!quote) {
    return { success: false, error: 'Quote expired or invalid. Request a new delivery quote.', status: 400 };
  }

  const drop = await prisma.drop.findUnique({ where: { id: dropId } });
  if (!drop || !drop.physicalEnabled) {
    return { success: false, error: 'Physical delivery not available', status: 400 };
  }
  if (drop.status !== 'live') {
    return { success: false, error: 'This Drop is sold or no longer available', status: 400 };
  }
  if (await dropHasSuccessfulSale(prisma, dropId)) {
    return { success: false, error: 'This Drop is sold', status: 400 };
  }
  if (quote.dropId && quote.dropId !== dropId) {
    return { success: false, error: 'Quote does not match this Drop', status: 400 };
  }

  const dropKobo = drop.price != null && drop.price > 0 ? Math.round(Number(drop.price)) : 0;
  const frameKobo =
    drop.physicalPrice != null && drop.physicalPrice >= 0
      ? Math.round(Number(drop.physicalPrice))
      : 0;
  const shippingFeeKobo = Math.round(Number(quote.feeKobo) || FLAT_DELIVERY_FEE_KOBO);
  const artworkKobo = dropKobo + frameKobo;
  const totalKobo = artworkKobo + shippingFeeKobo;

  const order = await prisma.physicalOrder.create({
    data: {
      id: randomUUID(),
      orderNumber: orderNumber(),
      buyerId,
      dropId,
      presetId: quote.presetId,
      sizeCode: quote.preset.code,
      quoteId: quote.id,
      artworkAmountKobo: artworkKobo,
      shippingFeeKobo,
      totalKobo,
      currency: 'NGN',
      addressSnapshot: quote.addressSnapshot,
      paymentStatus: 'pending',
      idempotencyKey: key,
      status: 'pending_payment',
    },
  });

  await prisma.shippingEvent.create({
    data: {
      id: randomUUID(),
      physicalOrderId: order.id,
      eventType: 'order_created',
      message: 'Physical order created — awaiting payment',
      actorId: buyerId,
    },
  });

  return { success: true, order };
}

async function markPhysicalOrderPaid(prisma, orderId, { providerReference, actorId } = {}) {
  const order = await prisma.physicalOrder.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: 'Order not found', status: 404 };
  if (order.paymentStatus === 'paid') {
    return { success: true, order, alreadyPaid: true };
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (!(await claimSale(tx, order.dropId, `order:${orderId}`))) return null;
    return tx.physicalOrder.update({
      where: { id: orderId },
      data: {
        paymentStatus: 'paid',
        status: 'paid',
        paidAt: new Date(),
        providerReference: providerReference || order.providerReference,
      },
    });
  });

  if (!updated) {
    await prisma.physicalOrder.update({
      where: { id: orderId },
      data: { paymentStatus: 'refunded', status: 'cancelled' },
    });
    const reference = providerReference || order.providerReference || order.idempotencyKey;
    await refundCharge(prisma, {
      reference,
      dropId: order.dropId,
      buyerId: order.buyerId,
      amountKobo: order.totalKobo,
    });
    return { success: false, lostSale: true, error: LOST_SALE_MESSAGE, status: 409 };
  }

  await prisma.shippingEvent.create({
    data: {
      id: randomUUID(),
      physicalOrderId: orderId,
      eventType: 'payment_received',
      message: 'Payment confirmed',
      actorId: actorId || null,
      rawPayload: providerReference ? JSON.stringify({ providerReference }) : null,
    },
  });

  // Creator wallet: 90% of artwork (base + frame). Delivery excluded.
  try {
    await creditCreatorForPhysicalOrder(prisma, updated);
  } catch (e) {
    console.error('Physical creator credit error:', e);
  }

  // 1-of-1: close Drop so no further digital or physical sales
  await markDropSold(prisma, order.dropId, 'physical_sale');

  return { success: true, order: updated };
}

async function listBuyerOrders(prisma, buyerId) {
  return prisma.physicalOrder.findMany({
    where: { buyerId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}

async function listAdminOrders(prisma, { status, take = 50 } = {}) {
  const where = status ? { status } : {};
  return prisma.physicalOrder.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take,
    include: {
      drop: { select: { id: true, title: true } },
      buyer: { select: { id: true, fullName: true, email: true, username: true } },
    },
  });
}

async function adminUpdateOrderStatus(prisma, orderId, status, { actorId, message } = {}) {
  if (!status) return { success: false, error: 'status required', status: 400 };
  const order = await prisma.physicalOrder.update({
    where: { id: orderId },
    data: { status },
  });
  await prisma.shippingEvent.create({
    data: {
      id: randomUUID(),
      physicalOrderId: orderId,
      eventType: 'status_updated',
      message: message || `Status → ${status}`,
      actorId: actorId || null,
    },
  });
  return { success: true, order };
}

module.exports = {
  listActivePresets,
  listAllPresets,
  upsertPreset,
  listAddresses,
  saveAddress,
  requestQuotes,
  createPhysicalOrder,
  initiatePhysicalPayment,
  markPhysicalOrderPaid,
  listBuyerOrders,
  listAdminOrders,
  adminUpdateOrderStatus,
  markDropSold,
  dropHasSuccessfulSale,
  creditCreatorForPhysicalOrder,
  ORIGIN,
  parseSizeCodes,
  FLAT_DELIVERY_FEE_KOBO,
};
