const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const shipping = require('../services/shipping/shipping.service');

async function seedShippingPresets(prisma) {
  const { randomUUID } = require('crypto');
  if (!prisma.shippingPackagePreset) return;
  const defaults = [
    { code: 'A4', label: 'A4 framed print', printWidthCm: 21, printHeightCm: 29.7, packageLengthCm: 35, packageWidthCm: 28, packageHeightCm: 6, packageWeightKg: 1.2, sortOrder: 1 },
    { code: 'A3', label: 'A3 framed print', printWidthCm: 29.7, printHeightCm: 42, packageLengthCm: 45, packageWidthCm: 35, packageHeightCm: 8, packageWeightKg: 1.8, sortOrder: 2 },
    { code: 'A2', label: 'A2 framed print', printWidthCm: 42, printHeightCm: 59.4, packageLengthCm: 65, packageWidthCm: 48, packageHeightCm: 10, packageWeightKg: 2.8, sortOrder: 3 },
    { code: 'A1', label: 'A1 framed print', printWidthCm: 59.4, printHeightCm: 84.1, packageLengthCm: 90, packageWidthCm: 65, packageHeightCm: 12, packageWeightKg: 4.0, sortOrder: 4 },
  ];
  for (const d of defaults) {
    try {
      await prisma.shippingPackagePreset.upsert({
        where: { code: d.code },
        create: { id: randomUUID(), ...d, frameType: 'standard', isActive: true, notes: 'Auto-seeded packaging preset' },
        update: { isActive: true },
      });
    } catch (e) {
      console.warn('seed preset', d.code, e.message);
    }
  }
}

router.get('/presets', authenticateToken, async (req, res) => {
  try {
    const presets = await shipping.listActivePresets(req.prisma);
    res.json({ success: true, presets });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Failed to load presets' });
  }
});

router.get('/addresses', authenticateToken, async (req, res) => {
  try {
    const addresses = await shipping.listAddresses(req.prisma, req.user.userId);
    res.json({ success: true, addresses });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Failed to load addresses' });
  }
});

router.post('/addresses', authenticateToken, async (req, res) => {
  try {
    const result = await shipping.saveAddress(req.prisma, req.user.userId, req.body || {});
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (e) {
    console.error('POST /shipping/addresses', e);
    res.status(500).json({
      success: false,
      message: 'Failed to save address',
      error: (e && e.message) || String(e),
    });
  }
});

router.post('/quotes', authenticateToken, async (req, res) => {
  try {
    const { dropId, sizeCode, address } = req.body || {};
    if (!dropId) {
      return res.status(400).json({ success: false, message: 'dropId required' });
    }
    await seedShippingPresets(req.prisma);
    const result = await shipping.requestQuotes(req.prisma, {
      userId: req.user.userId,
      dropId,
      sizeCode,
      address,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (e) {
    console.error('shipping quote', e);
    res.status(500).json({ success: false, message: 'Failed to get delivery quote' });
  }
});

router.post('/orders', authenticateToken, async (req, res) => {
  try {
    const { dropId, quoteId, includeDigital, idempotencyKey } = req.body || {};
    if (!dropId || !quoteId) {
      return res.status(400).json({ success: false, message: 'dropId and quoteId required' });
    }
    const result = await shipping.createPhysicalOrder(req.prisma, {
      userId: req.user.userId,
      dropId,
      quoteId,
      includeDigital: !!includeDigital,
      idempotencyKey,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (e) {
    console.error('physical order', e);
    res.status(500).json({ success: false, message: 'Failed to create order' });
  }
});

router.post('/orders/:id/pay', authenticateToken, async (req, res) => {
  try {
    let email = req.user.email || req.body?.email;
    if (!email) {
      const u = await req.prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { email: true },
      });
      email = u && u.email;
    }
    const result = await shipping.initiatePhysicalPayment(req.prisma, {
      orderId: req.params.id,
      buyerId: req.user.userId,
      buyerEmail: email,
      callbackUrl: req.body?.callbackUrl,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (e) {
    console.error('physical pay', e);
    res.status(500).json({ success: false, message: 'Failed to start payment' });
  }
});

router.get('/orders/mine', authenticateToken, async (req, res) => {
  try {
    const orders = await shipping.listBuyerOrders(req.prisma, req.user.userId);
    res.json({ success: true, orders });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Failed to load orders' });
  }
});

module.exports = router;
