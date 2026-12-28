/**
 * KRE8 Shipping service — quotes, addresses, physical orders (v1).
 * Delivery fee by destination after address (Abuja ₦5k / near ₦7k / far ₦8k).
 * Aligned to prisma schema: ShippingAddress / ShippingQuote / PhysicalOrder / ShippingPackagePreset.
 * Physical total = drop.price + physicalPrice (frame) + delivery fee.
 * First successful digital OR physical sale closes the Drop (1-of-1).
 * Creator earns 90% of artwork (base + frame); delivery fee is not creator revenue.
 */

const { randomUUID } = require('crypto');
const { initiatePhysicalPayment } = require('./shipping.payment');
const { getQuoteProvider } = require('./providers');
const { FLAT_DELIVERY_FEE_KOBO, deliveryFeeKoboForState } = require('./providers/manual.provider');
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

function snap(obj) {
  try {
    return JSON.stringify(obj || {});
  } catch (e) {
    return '{}';
  }
}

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
    return paidPhysical > 0;
  } catch (e) {
    return false;
  }
}

async function creditCreatorForPhysicalOrder(prisma, order) {
  if (!order || !order.dropId) return;
  const drop = await prisma.drop.findUnique({
    where: { id: order.dropId },
    select: { creatorId: true, price: true, physicalPrice: true },
  });
  if (!drop || !drop.creatorId) return;
  const artworkKobo =
    Math.round(Number(order.artworkAmountKobo) || 0) ||
    Math.round(Number(drop.price) || 0) + Math.round(Number(drop.physicalPrice) || 0);
  if (artworkKobo <= 0) return;
  const creatorShare = Math.floor(artworkKobo * (1 - COMMISSION_RATE));
  if (creatorShare <= 0) return;
  try {
    await triggerAutoPayout(prisma, {
      creatorId: drop.creatorId,
      amountKobo: creatorShare,
      source: 'physical_order',
      sourceId: order.id,
      note: `Physical sale ${order.orderNumber || order.id}`,
    });
  } catch (e) {
    console.error('creditCreatorForPhysicalOrder:', e.message || e);
  }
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
  const code = String(data.code || '').toUpperCase().trim();
  if (!code) return { success: false, error: 'code required', status: 400 };
  const preset = await prisma.shippingPackagePreset.upsert({
    where: { code },
    create: {
      code,
      label: data.label || code,
      printWidthCm: data.printWidthCm != null ? Number(data.printWidthCm) : null,
      printHeightCm: data.printHeightCm != null ? Number(data.printHeightCm) : null,
      packageLengthCm: Number(data.packageLengthCm || data.lengthCm) || 30,
      packageWidthCm: Number(data.packageWidthCm || data.widthCm) || 40,
      packageHeightCm: Number(data.packageHeightCm || data.heightCm) || 5,
      packageWeightKg: Number(data.packageWeightKg || data.weightKg) || 1,
      frameType: data.frameType || 'standard',
      isActive: data.isActive !== false && data.active !== false,
      sortOrder: Number(data.sortOrder) || 0,
      notes: data.notes || null,
    },
    update: {
      label: data.label,
      packageLengthCm:
        data.packageLengthCm != null || data.lengthCm != null
          ? Number(data.packageLengthCm || data.lengthCm)
          : undefined,
      packageWidthCm:
        data.packageWidthCm != null || data.widthCm != null
          ? Number(data.packageWidthCm || data.widthCm)
          : undefined,
      packageHeightCm:
        data.packageHeightCm != null || data.heightCm != null
          ? Number(data.packageHeightCm || data.heightCm)
          : undefined,
      packageWeightKg:
        data.packageWeightKg != null || data.weightKg != null
          ? Number(data.packageWeightKg || data.weightKg)
          : undefined,
      isActive: data.isActive != null ? !!data.isActive : data.active != null ? !!data.active : undefined,
      sortOrder: data.sortOrder != null ? Number(data.sortOrder) : undefined,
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
  const { id, fullName, phone, state, city, street, landmark, isDefault, postalCode, instructions } =
    body || {};
  if (!userId) {
    return { success: false, error: 'Not authenticated', status: 401 };
  }
  if (!fullName || !phone || !state || !city || !street) {
    return {
      success: false,
      error: 'fullName, phone, state, city, street required',
      status: 400,
    };
  }
  if (isDefault) {
    await prisma.shippingAddress.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  }
  let address;
  if (id) {
    const existing = await prisma.shippingAddress.findFirst({ where: { id, userId } });
    if (!existing) {
      return { success: false, error: 'Address not found', status: 404 };
    }
    address = await prisma.shippingAddress.update({
      where: { id },
      data: {
        fullName: String(fullName).trim(),
        phone: String(phone).trim(),
        state: String(state).trim(),
        city: String(city).trim(),
        street: String(street).trim(),
        landmark: landmark ? String(landmark).trim() : null,
        postalCode: postalCode ? String(postalCode).trim() : null,
        instructions: instructions ? String(instructions).trim() : null,
        isDefault: !!isDefault,
      },
    });
  } else {
    address = await prisma.shippingAddress.create({
      data: {
        userId,
        fullName: String(fullName).trim(),
        phone: String(phone).trim(),
        state: String(state).trim(),
        city: String(city).trim(),
        street: String(street).trim(),
        landmark: landmark ? String(landmark).trim() : null,
        postalCode: postalCode ? String(postalCode).trim() : null,
        instructions: instructions ? String(instructions).trim() : null,
        isDefault: !!isDefault,
      },
    });
  }
  return { success: true, address };
}

async function ensurePreset(prisma, sizeCode) {
  const code = String(sizeCode || 'A3').toUpperCase();
  let preset = await prisma.shippingPackagePreset.findFirst({
    where: { code, isActive: true },
  });
  if (preset) return preset;
  preset = await prisma.shippingPackagePreset.findFirst({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });
  if (preset) return preset;
  return prisma.shippingPackagePreset.create({
    data: {
      code: 'A3',
      label: 'A3 framed print',
      printWidthCm: 29.7,
      printHeightCm: 42,
      packageLengthCm: 45,
      packageWidthCm: 35,
      packageHeightCm: 8,
      packageWeightKg: 1.8,
      frameType: 'standard',
      isActive: true,
      sortOrder: 2,
      notes: 'Auto-created fallback preset',
    },
  });
}

async function requestQuotes(prisma, { userId, dropId, sizeCode, address }) {
  if (!dropId || !address) {
    return { success: false, error: 'dropId and address required', status: 400 };
  }
  const drop = await prisma.drop.findUnique({
    where: { id: dropId },
    select: {
      id: true,
      title: true,
      status: true,
      physicalEnabled: true,
      physicalSizeCodes: true,
      physicalPrice: true,
      price: true,
    },
  });
  if (!drop) return { success: false, error: 'Drop not found', status: 404 };
  if (!drop.physicalEnabled) {
    return { success: false, error: 'This Drop does not offer framed print delivery', status: 400 };
  }
  if (drop.status !== 'live') {
    return { success: false, error: 'Drop is not available for purchase', status: 400 };
  }
  if (await dropHasSuccessfulSale(prisma, dropId)) {
    return { success: false, error: 'This Drop has already been sold', status: 409 };
  }

  const codes = parseSizeCodes(drop.physicalSizeCodes);
  const presetCode = (sizeCode && String(sizeCode).toUpperCase()) || codes[0] || 'A3';
  const preset = await ensurePreset(prisma, presetCode);

  const provider = getQuoteProvider();
  const rates = await provider.getRates({ address, packagePreset: preset });
  const services =
    (rates && Array.isArray(rates.services) && rates.services) ||
    (Array.isArray(rates) ? rates : rates && rates.rates ? rates.rates : []);

  const flatFee = deliveryFeeKoboForState(address && address.state);
  const expiresAt = new Date(Date.now() + QUOTE_TTL_MS);
  const originSnapshot = snap(ORIGIN);
  const addressSnapshot = snap({
    fullName: address.fullName,
    phone: address.phone,
    state: address.state,
    city: address.city,
    street: address.street,
    landmark: address.landmark || null,
  });
  const packageSnapshot = snap({
    code: preset.code,
    label: preset.label,
    packageLengthCm: preset.packageLengthCm,
    packageWidthCm: preset.packageWidthCm,
    packageHeightCm: preset.packageHeightCm,
    packageWeightKg: preset.packageWeightKg,
  });

  const quotes = [];
  const toCreate =
    services.length > 0
      ? services
      : [
          {
            serviceCode: 'manual_ng',
            serviceName: 'Delivery (Nigeria)',
            feeKobo: flatFee,
            provider: 'MANUAL',
          },
        ];

  for (const s of toCreate) {
    const feeKobo = Math.round(Number(s.feeKobo) || flatFee);
    const q = await prisma.shippingQuote.create({
      data: {
        id: randomUUID(),
        userId: userId || null,
        dropId,
        presetId: preset.id,
        provider: String(s.provider || rates.provider || 'MANUAL'),
        serviceCode: String(s.serviceCode || s.code || 'manual_ng'),
        serviceName: String(s.serviceName || s.name || 'Delivery (Nigeria)'),
        feeKobo,
        currency: s.currency || 'NGN',
        originSnapshot,
        addressSnapshot,
        packageSnapshot,
        expiresAt,
        status: 'active',
        rawResponse: rates && rates.note ? snap({ note: rates.note }) : null,
      },
    });
    quotes.push(q);
  }

  const note =
    (rates && rates.note) ||
    'Delivery fee is based on your state (Abuja ₦5,000 · near ₦7,000 · rest ₦8,000).';

  return {
    success: true,
    quotes: quotes.map((q) => ({
      id: q.id,
      feeKobo: q.feeKobo,
      serviceName: q.serviceName,
      serviceCode: q.serviceCode,
      carrier: q.provider,
      etaDaysMin: 3,
      etaDaysMax: 5,
      expiresAt: q.expiresAt,
      sizeCode: preset.code,
    })),
    note,
    origin: ORIGIN,
  };
}

async function createPhysicalOrder(prisma, { userId, dropId, quoteId, idempotencyKey }) {
  if (!dropId || !quoteId) {
    return { success: false, error: 'dropId and quoteId required', status: 400 };
  }
  const drop = await prisma.drop.findUnique({
    where: { id: dropId },
    select: {
      id: true,
      title: true,
      status: true,
      physicalEnabled: true,
      physicalPrice: true,
      physicalSizeCodes: true,
      price: true,
      creatorId: true,
    },
  });
  if (!drop) return { success: false, error: 'Drop not found', status: 404 };
  if (!drop.physicalEnabled) {
    return { success: false, error: 'Physical delivery not enabled', status: 400 };
  }
  if (drop.status !== 'live') {
    return { success: false, error: 'Drop is not available', status: 400 };
  }
  if (await dropHasSuccessfulSale(prisma, dropId)) {
    return { success: false, error: LOST_SALE_MESSAGE, status: 409 };
  }

  const quote = await prisma.shippingQuote.findFirst({
    where: { id: quoteId, dropId },
  });
  if (!quote) return { success: false, error: 'Quote not found or expired', status: 404 };
  if (quote.expiresAt && new Date(quote.expiresAt) < new Date()) {
    return { success: false, error: 'Quote expired — request a new delivery price', status: 400 };
  }

  const dropKobo = Math.round(Number(drop.price) || 0);
  const frameKobo = Math.round(Number(drop.physicalPrice) || 0);
  const artworkAmountKobo = dropKobo + frameKobo;
  const shippingFeeKobo = Math.round(Number(quote.feeKobo) || FLAT_DELIVERY_FEE_KOBO);
  const totalKobo = artworkAmountKobo + shippingFeeKobo;

  let sizeCode = 'A3';
  try {
    const pkg = JSON.parse(quote.packageSnapshot || '{}');
    if (pkg.code) sizeCode = String(pkg.code).toUpperCase();
  } catch (e) {
    const codes = parseSizeCodes(drop.physicalSizeCodes);
    if (codes[0]) sizeCode = codes[0];
  }

  const claim = await claimSale(prisma, {
    dropId,
    buyerId: userId,
    kind: 'physical',
    idempotencyKey: idempotencyKey || `phys-${dropId}-${quoteId}`,
  });
  if (!claim.ok) {
    return { success: false, error: claim.error || LOST_SALE_MESSAGE, status: 409 };
  }

  const order = await prisma.physicalOrder.create({
    data: {
      id: randomUUID(),
      orderNumber: orderNumber(),
      dropId,
      buyerId: userId,
      presetId: quote.presetId,
      sizeCode,
      quoteId: quote.id,
      artworkAmountKobo,
      shippingFeeKobo,
      totalKobo,
      currency: 'NGN',
      addressSnapshot: quote.addressSnapshot,
      paymentStatus: 'pending',
      status: 'pending_payment',
      provider: 'paystack',
      idempotencyKey: idempotencyKey || `phys-${dropId}-${quoteId}-${Date.now()}`,
    },
  });

  await prisma.shippingEvent.create({
    data: {
      id: randomUUID(),
      physicalOrderId: order.id,
      eventType: 'order_created',
      message: 'Physical order created',
      actorId: userId || null,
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

  const updated = await prisma.physicalOrder.update({
    where: { id: orderId },
    data: {
      paymentStatus: 'paid',
      status: 'paid',
      paidAt: new Date(),
      providerReference: providerReference || order.providerReference || null,
    },
  });

  const otherPaid = await prisma.physicalOrder.count({
    where: {
      dropId: order.dropId,
      paymentStatus: 'paid',
      id: { not: orderId },
    },
  });
  const paidDigital = await prisma.dropPurchase.count({
    where: { dropId: order.dropId, paymentStatus: 'success' },
  });
  if (otherPaid > 0 || paidDigital > 0) {
    const reference = providerReference || order.providerReference || order.idempotencyKey;
    try {
      await refundCharge(prisma, {
        reference,
        dropId: order.dropId,
        buyerId: order.buyerId,
        amountKobo: order.totalKobo,
      });
    } catch (e) {
      console.error('lost-sale refund error:', e.message || e);
    }
    return { success: false, lostSale: true, error: LOST_SALE_MESSAGE, status: 409 };
  }

  await prisma.shippingEvent.create({
    data: {
      id: randomUUID(),
      physicalOrderId: orderId,
      eventType: 'payment_received',
      message: 'Payment confirmed',
      actorId: actorId || null,
      rawPayload: providerReference ? snap({ providerReference }) : null,
    },
  });

  try {
    await creditCreatorForPhysicalOrder(prisma, updated);
  } catch (e) {
    console.error('Physical creator credit error:', e);
  }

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
