/**
 * KRE8 Shipping service — quotes, addresses, physical orders (v1).
 * Speedaf live quotes later; MANUAL provider is default.
 * Print size is fixed per Drop by the seller; buyers only see it.
 */

const { randomUUID } = require('crypto');
const { getQuoteProvider } = require('./providers');

const QUOTE_TTL_MS = 30 * 60 * 1000;

const ORIGIN = {
  city: process.env.SHIPPING_ORIGIN_CITY || 'Abuja',
  state: process.env.SHIPPING_ORIGIN_STATE || 'FCT',
  country: 'NG',
  label: process.env.SHIPPING_ORIGIN_LABEL || 'KRE8 Fulfilment — Abuja',
};

function parseSizeCodes(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String);
  try {
    const j = JSON.parse(raw);
    return Array.isArray(j) ? j.map(String) : [];
  } catch {
    return String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

function orderNumber() {
  const n = Date.now().toString(36).toUpperCase();
  const r = randomUUID().slice(0, 4).toUpperCase();
  return `KR${n}${r}`;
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
  const code = String(data.code || '').trim().toUpperCase();
  if (!code) return { success: false, error: 'code required', status: 400 };
  const payload = {
    code,
    label: String(data.label || code).trim(),
    printWidthCm: data.printWidthCm != null ? Number(data.printWidthCm) : null,
    printHeightCm: data.printHeightCm != null ? Number(data.printHeightCm) : null,
    packageLengthCm: Number(data.packageLengthCm),
    packageWidthCm: Number(data.packageWidthCm),
    packageHeightCm: Number(data.packageHeightCm),
    packageWeightKg: Number(data.packageWeightKg),
    frameType: String(data.frameType || 'standard'),
    isActive: data.isActive !== false,
    sortOrder: parseInt(data.sortOrder, 10) || 0,
    notes: data.notes != null ? String(data.notes) : null,
  };
  if (
    [payload.packageLengthCm, payload.packageWidthCm, payload.packageHeightCm, payload.packageWeightKg].some(
      (n) => !Number.isFinite(n) || n <= 0
    )
  ) {
    return { success: false, error: 'Package dimensions and weight must be positive numbers', status: 400 };
  }
  const preset = await prisma.shippingPackagePreset.upsert({
    where: { code },
    create: { id: randomUUID(), ...payload },
    update: payload,
  });
  return { success: true, preset };
}

function validateAddressInput(body) {
  const fullName = String(body.fullName || '').trim();
  const phone = String(body.phone || '').trim();
  const state = String(body.state || '').trim();
  const city = String(body.city || '').trim();
  const street = String(body.street || '').trim();
  if (!fullName || !phone || !state || !city || !street) {
    return { ok: false, error: 'fullName, phone, state, city and street are required' };
  }
  return {
    ok: true,
    address: {
      fullName,
      phone,
      state,
      city,
      street,
      landmark: body.landmark ? String(body.landmark).trim() : null,
      postalCode: body.postalCode ? String(body.postalCode).trim() : null,
      instructions: body.instructions ? String(body.instructions).trim() : null,
    },
  };
}

async function saveAddress(prisma, userId, body) {
  const v = validateAddressInput(body);
  if (!v.ok) return { success: false, error: v.error, status: 400 };
  if (body.isDefault) {
    await prisma.shippingAddress.updateMany({ where: { userId }, data: { isDefault: false } });
  }
  const row = await prisma.shippingAddress.create({
    data: { id: randomUUID(), userId, ...v.address, isDefault: !!body.isDefault },
  });
  return { success: true, address: row };
}

async function listAddresses(prisma, userId) {
  return prisma.shippingAddress.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
  });
}

async function requestQuotes(prisma, { userId, dropId, sizeCode, address }) {
  const v = validateAddressInput(address || {});
  if (!v.ok) return { success: false, error: v.error, status: 400 };

  const drop = await prisma.drop.findUnique({ where: { id: dropId } });
  if (!drop) return { success: false, error: 'Drop not found', status: 404 };
  if (!drop.physicalEnabled) {
    return { success: false, error: 'Physical delivery is not offered on this Drop', status: 400 };
  }

  // Fixed size per Drop: seller sets one print size; buyer cannot choose another.
  const allowed = parseSizeCodes(drop.physicalSizeCodes);
  const sellerSize = allowed[0] ? String(allowed[0]).trim().toUpperCase() : '';
  if (!sellerSize) {
    return { success: false, error: 'This Drop has no print size configured', status: 400 };
  }
  const code = sellerSize;
  if (sizeCode && String(sizeCode).trim().toUpperCase() !== code) {
    return {
      success: false,
      error: `This print is only available in ${code}`,
      status: 400,
    };
  }

  const preset = await prisma.shippingPackagePreset.findFirst({ where: { code, isActive: true } });
  if (!preset) {
    return { success: false, error: `No active packaging preset for ${code}`, status: 400 };
  }

  const provider = getQuoteProvider();
  const rates = await provider.getRates({ address: v.address, packagePreset: preset });
  if (!rates.services || !rates.services.length) {
    return {
      success: false,
      error: rates.error || 'No delivery options for this address',
      status: rates.status || 400,
    };
  }

  const expiresAt = new Date(Date.now() + QUOTE_TTL_MS);
  const originSnapshot = JSON.stringify(ORIGIN);
  const addressSnapshot = JSON.stringify(v.address);
  const packageSnapshot = JSON.stringify({
    code: preset.code,
    lengthCm: preset.packageLengthCm,
    widthCm: preset.packageWidthCm,
    heightCm: preset.packageHeightCm,
    weightKg: preset.packageWeightKg,
    frameType: preset.frameType,
  });

  const quotes = [];
  for (const s of rates.services) {
    const q = await prisma.shippingQuote.create({
      data: {
        id: randomUUID(),
        userId: userId || null,
        dropId,
        presetId: preset.id,
        provider: s.provider || rates.provider || 'MANUAL',
        serviceCode: s.serviceCode,
        serviceName: s.serviceName,
        feeKobo: Math.round(Number(s.feeKobo) || 0),
        currency: s.currency || 'NGN',
        originSnapshot,
        addressSnapshot,
        packageSnapshot,
        expiresAt,
        rawResponse: JSON.stringify(s),
        status: 'active',
      },
    });
    quotes.push({
      id: q.id,
      serviceCode: q.serviceCode,
      serviceName: q.serviceName,
      feeKobo: q.feeKobo,
      currency: q.currency,
      expiresAt: q.expiresAt,
      etaText: s.etaText || null,
      provider: q.provider,
    });
  }

  const artworkKobo =
    drop.physicalPrice != null && drop.physicalPrice >= 0 ? drop.physicalPrice : 0;

  return {
    success: true,
    dropId,
    sizeCode: code,
    preset: { id: preset.id, code: preset.code, label: preset.label },
    artworkAmountKobo: artworkKobo,
    digitalPriceKobo: drop.price || 0,
    quotes,
    note: rates.note || null,
    expiresAt,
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
  if (quote.dropId && quote.dropId !== dropId) {
    return { success: false, error: 'Quote does not match this Drop', status: 400 };
  }

  const artworkKobo =
    drop.physicalPrice != null && drop.physicalPrice >= 0 ? drop.physicalPrice : 0;
  let digitalKobo = 0;
  if (includeDigital && drop.price > 0) digitalKobo = drop.price;
  const shippingFeeKobo = quote.feeKobo;
  const totalKobo = artworkKobo + digitalKobo + shippingFeeKobo;

  const order = await prisma.physicalOrder.create({
    data: {
      id: randomUUID(),
      orderNumber: orderNumber(),
      buyerId,
      dropId,
      presetId: quote.presetId,
      sizeCode: quote.preset.code,
      quoteId: quote.id,
      artworkAmountKobo: artworkKobo + digitalKobo,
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
  if (order.paymentStatus === 'paid') return { success: true, order, alreadyPaid: true };

  const updated = await prisma.physicalOrder.update({
    where: { id: orderId },
    data: {
      paymentStatus: 'paid',
      status: 'paid',
      paidAt: new Date(),
      providerReference: providerReference || order.providerReference,
    },
  });

  await prisma.shipment.upsert({
    where: { physicalOrderId: orderId },
    create: {
      id: randomUUID(),
      physicalOrderId: orderId,
      provider: 'MANUAL',
      shippingFeeKobo: order.shippingFeeKobo,
      status: 'pending_booking',
      idempotencyKey: `ship-${orderId}`,
    },
    update: {},
  });

  await prisma.shippingEvent.create({
    data: {
      id: randomUUID(),
      physicalOrderId: orderId,
      eventType: 'payment_confirmed',
      message: 'Payment verified — eligible for packaging and dispatch',
      actorId: actorId || null,
    },
  });

  return { success: true, order: updated };
}

async function listBuyerOrders(prisma, buyerId) {
  return prisma.physicalOrder.findMany({
    where: { buyerId },
    orderBy: { createdAt: 'desc' },
    include: {
      drop: { select: { id: true, title: true, coverImage: true, slug: true } },
      preset: true,
      shipment: true,
    },
  });
}

async function listAdminOrders(prisma, { status, take = 50 } = {}) {
  const where = status && status !== 'all' ? { status } : {};
  return prisma.physicalOrder.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take,
    include: {
      drop: { select: { id: true, title: true, slug: true } },
      buyer: { select: { id: true, fullName: true, email: true, phoneNumber: true } },
      preset: true,
      shipment: true,
    },
  });
}

async function adminUpdateOrderStatus(prisma, orderId, status, { actorId, message } = {}) {
  const allowed = [
    'pending_payment', 'paid', 'preparing', 'dispatched', 'in_transit', 'delivered', 'cancelled', 'needs_attention',
  ];
  if (!allowed.includes(status)) {
    return { success: false, error: 'Invalid status', status: 400 };
  }
  const order = await prisma.physicalOrder.update({ where: { id: orderId }, data: { status } });
  await prisma.shippingEvent.create({
    data: {
      id: randomUUID(),
      physicalOrderId: orderId,
      eventType: 'status_change',
      message: message || `Status → ${status}`,
      actorId: actorId || null,
    },
  });
  return { success: true, order };
}

module.exports = {
  ORIGIN,
  QUOTE_TTL_MS,
  parseSizeCodes,
  listActivePresets,
  listAllPresets,
  upsertPreset,
  validateAddressInput,
  saveAddress,
  listAddresses,
  requestQuotes,
  getActiveQuote,
  createPhysicalOrder,
  markPhysicalOrderPaid,
  listBuyerOrders,
  listAdminOrders,
  adminUpdateOrderStatus,
};
