const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const shipping = require('../services/shipping/shipping.service');

function requireAdmin(req, res, next) {
  const role = String(req.user?.role || '').toLowerCase();
  const userType = String(req.user?.userType || '').toLowerCase();
  if (['admin', 'super_admin'].includes(role) || ['admin', 'super_admin'].includes(userType)) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Admin only' });
}

router.get('/presets', async (req, res) => {
  try {
    const presets = await shipping.listActivePresets(req.prisma);
    res.json({ success: true, presets });
  } catch (e) {
    console.error('shipping presets', e);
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
    console.error(e);
    res.status(500).json({ success: false, message: 'Failed to save address' });
  }
});

router.post('/quotes', authenticateToken, async (req, res) => {
  try {
    const { dropId, sizeCode, address } = req.body || {};
    if (!dropId) {
      return res.status(400).json({ success: false, message: 'dropId required' });
    }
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
      buyerId: req.user.userId,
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
    const email = req.user.email || req.body?.email;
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

router.get('/admin/presets', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const presets = await shipping.listAllPresets(req.prisma);
    res.json({ success: true, presets });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to load presets' });
  }
});

router.put('/admin/presets/:code', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await shipping.upsertPreset(req.prisma, {
      ...(req.body || {}),
      code: req.params.code,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Failed to save preset' });
  }
});

router.get('/admin/orders', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const orders = await shipping.listAdminOrders(req.prisma, {
      status: req.query.status,
      take: parseInt(req.query.limit, 10) || 50,
    });
    res.json({ success: true, orders });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Failed to load orders' });
  }
});

router.patch('/admin/orders/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await shipping.adminUpdateOrderStatus(req.prisma, req.params.id, req.body?.status, {
      actorId: req.user.userId,
      message: req.body?.message,
    });
    if (!result.success) return res.status(result.status || 400).json(result);
    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: 'Failed to update status' });
  }
});

module.exports = router;
