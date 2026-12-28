/**
 * KRE8 Drops — Paystack payment service
 *
 * Buyer is charged listed price + estimated Paystack local fee so that
 * settlement ≈ listed price. Platform 10% and creator 90% are computed on
 * the listed price (not eroded by gateway fees).
 *
 * Webhooks:
 * - charge.success → grant access + credit creator + auto-transfer
 * - charge.success (physical) → mark PhysicalOrder paid
 * - transfer.success / transfer.failed / transfer.reversed → update CreatorPayout
 */

const crypto = require('crypto');
const axios = require('axios');
const { randomUUID } = require('crypto');
const { isDropOnSale } = require('./dropService');
const { hasEntitlement, fulfillSuccessfulPayment } = require('./entitlementService');
const { feeBreakdown } = require('../utils/paystackFees');

const PAYSTACK_BASE = 'https://api.paystack.co';
const { PENDING_TTL_MS } = require('./pendingExpiry');

function getSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured');
  }
  return key;
}

async function expireStalePendingPurchases(prisma, { buyerId, dropId } = {}) {
  const where = {
    paymentStatus: 'pending',
    updatedAt: { lt: new Date(Date.now() - PENDING_TTL_MS) },
  };
  if (buyerId) where.buyerId = buyerId;
  if (dropId) where.dropId = dropId;

  const result = await prisma.dropPurchase.updateMany({
    where,
    data: { paymentStatus: 'failed' },
  });
  return result.count || 0;
}

function verifyPaystackSignature(rawBody, signatureHeader) {
  if (!signatureHeader || !rawBody) return false;
  const hash = crypto
    .createHmac('sha512', getSecretKey())
    .update(rawBody)
    .digest('hex');
  return hash === signatureHeader;
}

async function initiateCheckout(prisma, { dropId, buyerId, buyerEmail, callbackUrl }) {
  await expireStalePendingPurchases(prisma, { buyerId, dropId });

  const drop = await prisma.drop.findUnique({
    where: { id: dropId },
    include: {
      creator: { select: { id: true, fullName: true } },
    },
  });

  if (!drop) {
    return { success: false, error: 'Drop not found', status: 404 };
  }
  if (drop.creatorId === buyerId) {
    return { success: false, error: 'You cannot purchase your own Drop', status: 400 };
  }
  if (!isDropOnSale(drop)) {
    return { success: false, error: 'This Drop is not currently on sale', status: 400 };
  }

  const already = await hasEntitlement(prisma, buyerId, dropId);
  if (already) {
    return { success: false, error: 'You already own this Drop', status: 400 };
  }

  const listedAmount = Math.round(Number(drop.price) || 0);
  if (listedAmount <= 0) {
    return { success: false, error: 'This Drop is free — use claim instead of checkout', status: 400 };
  }

  const fees = feeBreakdown(listedAmount);
  const chargeAmount = fees.chargeAmount;

  let purchase = await prisma.dropPurchase.findUnique({
    where: { dropId_buyerId: { dropId, buyerId } },
  });

  if (purchase && purchase.paymentStatus === 'success') {
    return { success: false, error: 'You already own this Drop', status: 400 };
  }

  const idempotencyKey = `drop_${dropId}_${buyerId}_${randomUUID().slice(0, 8)}`;

  if (!purchase) {
    purchase = await prisma.dropPurchase.create({
      data: {
        dropId,
        buyerId,
        amount: chargeAmount,
        currency: drop.currency || 'NGN',
        paymentStatus: 'pending',
        provider: 'paystack',
        idempotencyKey,
      },
    });
  } else {
    purchase = await prisma.dropPurchase.update({
      where: { id: purchase.id },
      data: {
        amount: chargeAmount,
        currency: drop.currency || 'NGN',
        paymentStatus: 'pending',
        provider: 'paystack',
        providerReference: null,
        idempotencyKey,
        paidAt: null,
      },
    });
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://kre8.ng';
  const finalCallback =
    callbackUrl ||
    `${frontendUrl}/drops/${drop.slug || drop.id}/success?reference={reference}`;

  const payload = {
    email: buyerEmail,
    amount: chargeAmount,
    currency: drop.currency || 'NGN',
    reference: idempotencyKey,
    callback_url: finalCallback.replace('{reference}', idempotencyKey),
    metadata: {
      dropId,
      buyerId,
      purchaseId: purchase.id,
      dropTitle: drop.title,
      listedAmount,
      estimatedFee: fees.estimatedFee,
      chargeAmount,
      custom_fields: [
        { display_name: 'Drop', variable_name: 'drop_title', value: drop.title },
        { display_name: 'Purchase ID', variable_name: 'purchase_id', value: purchase.id },
        { display_name: 'Listed price (kobo)', variable_name: 'listed_amount', value: String(listedAmount) },
      ],
    },
  };

  try {
    const response = await axios.post(
      `${PAYSTACK_BASE}/transaction/initialize`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${getSecretKey()}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    );

    const data = response.data;
    if (!data.status || !data.data) {
      await prisma.dropPurchase.update({
        where: { id: purchase.id },
        data: { paymentStatus: 'failed' },
      }).catch(() => null);
      return {
        success: false,
        error: data.message || 'Failed to initialize payment',
        status: 502,
      };
    }

    await prisma.dropPurchase.update({
      where: { id: purchase.id },
      data: {
        providerReference: data.data.reference || idempotencyKey,
        paymentStatus: 'pending',
      },
    });

    return {
      success: true,
      authorizationUrl: data.data.authorization_url,
      accessCode: data.data.access_code,
      reference: data.data.reference || idempotencyKey,
      purchaseId: purchase.id,
      amount: chargeAmount,
      listedAmount,
      estimatedFee: fees.estimatedFee,
      currency: drop.currency || 'NGN',
    };
  } catch (err) {
    console.error('Paystack initialize error:', err.response?.data || err.message);
    await prisma.dropPurchase.update({
      where: { id: purchase.id },
      data: { paymentStatus: 'failed' },
    }).catch(() => null);
    return {
      success: false,
      error: err.response?.data?.message || 'Payment provider error',
      status: 502,
    };
  }
}

async function verifyTransaction(reference) {
  try {
    const response = await axios.get(
      `${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${getSecretKey()}` },
        timeout: 15000,
      }
    );
    return response.data;
  } catch (err) {
    console.error('Paystack verify error:', err.response?.data || err.message);
    return null;
  }
}

async function processSuccessfulCharge(prisma, {
  reference,
  amountKobo,
  currency = 'NGN',
  metadata = {},
  processingFeeKobo = 0,
}) {
  // Physical framed-print orders (shipping checkout)
  const physicalOrderId =
    metadata.physicalOrderId ||
    (metadata.type === 'physical_order' && (metadata.orderId || metadata.physical_order_id));
  if (physicalOrderId) {
    try {
      const shipping = require('./shipping/shipping.service');
      const paid = await shipping.markPhysicalOrderPaid(prisma, physicalOrderId, {
        providerReference: reference,
      });
      if (paid && paid.success) {
        return {
          success: true,
          alreadyProcessed: !!paid.alreadyPaid,
          purchase: null,
          physicalOrder: paid.order,
        };
      }
      return {
        success: false,
        lostSale: !!(paid && paid.lostSale),
        error: (paid && paid.error) || 'Physical order fulfill failed',
      };
    } catch (e) {
      console.error('Physical order fulfill error:', e);
      return { success: false, error: e.message || 'Physical order fulfill failed' };
    }
  }

  const dropId = metadata.dropId;
  const buyerId = metadata.buyerId;
  const purchaseId = metadata.purchaseId;
  const listedAmount = metadata.listedAmount != null
    ? Math.round(Number(metadata.listedAmount))
    : undefined;

  if (!dropId || !buyerId) {
    const existing = await prisma.dropPurchase.findFirst({
      where: {
        OR: [{ providerReference: reference }, { idempotencyKey: reference }],
      },
    });
    if (!existing) {
      return { success: false, error: 'Cannot map payment to a Drop purchase' };
    }
    let listed = listedAmount;
    if (listed == null) {
      const drop = await prisma.drop.findUnique({
        where: { id: existing.dropId },
        select: { price: true },
      });
      listed = drop ? Math.round(Number(drop.price) || 0) : existing.amount;
    }
    return fulfillSuccessfulPayment(prisma, {
      dropId: existing.dropId,
      buyerId: existing.buyerId,
      amountKobo: amountKobo || existing.amount,
      listedAmountKobo: listed,
      currency: currency || existing.currency,
      providerReference: reference,
      idempotencyKey: existing.idempotencyKey,
      processingFeeKobo,
    });
  }

  let idempotencyKey = reference;
  if (purchaseId) {
    const p = await prisma.dropPurchase.findUnique({ where: { id: purchaseId } });
    if (p) idempotencyKey = p.idempotencyKey;
  }

  let listed = listedAmount;
  if (listed == null) {
    const drop = await prisma.drop.findUnique({
      where: { id: dropId },
      select: { price: true },
    });
    listed = drop ? Math.round(Number(drop.price) || 0) : amountKobo;
  }

  return fulfillSuccessfulPayment(prisma, {
    dropId,
    buyerId,
    amountKobo,
    listedAmountKobo: listed,
    currency,
    providerReference: reference,
    idempotencyKey,
    processingFeeKobo,
  });
}

async function findPayoutByTransferData(prisma, data) {
  const refs = [
    data.reference,
    data.transfer_code,
    data.transfer_code && String(data.transfer_code),
  ].filter(Boolean);

  for (const ref of refs) {
    const row = await prisma.creatorPayout.findFirst({
      where: { providerReference: String(ref) },
    });
    if (row) return row;
  }
  return null;
}

async function handleTransferWebhook(prisma, event, data) {
  const row = await findPayoutByTransferData(prisma, data || {});

  if (!row) {
    console.warn('Transfer webhook: no CreatorPayout for', data?.reference, data?.transfer_code, event);
    return { success: true, message: 'No matching payout record' };
  }

  if (event === 'transfer.success') {
    if (row.status === 'paid') {
      return { success: true, message: 'Payout already marked paid', alreadyProcessed: true };
    }
    await prisma.$transaction(async (tx) => {
      const current = await tx.creatorPayout.findUnique({ where: { id: row.id } });
      if (!current || current.status === 'paid') return;

      await tx.creatorPayout.update({
        where: { id: row.id },
        data: {
          status: 'paid',
          providerReference:
            data.transfer_code || data.reference || row.providerReference,
          processedAt: new Date(),
          failureReason: null,
        },
      });

      if (current.status === 'processing' || current.status === 'pending') {
        await tx.creatorBalance.update({
          where: { creatorId: row.creatorId },
          data: { paidBalance: { increment: row.amount } },
        });
      }
    });
    return { success: true, message: 'Payout marked paid' };
  }

  if (event === 'transfer.failed' || event === 'transfer.reversed') {
    if (row.status === 'failed' && event === 'transfer.failed') {
      return { success: true, message: 'Payout already failed', alreadyProcessed: true };
    }
    const reason =
      data.reason ||
      data.gateway_response ||
      data.message ||
      event;

    await prisma.$transaction(async (tx) => {
      const current = await tx.creatorPayout.findUnique({ where: { id: row.id } });
      if (!current) return;

      if (current.status === 'paid') {
        await tx.creatorPayout.update({
          where: { id: row.id },
          data: {
            status: 'failed',
            failureReason: String(reason).slice(0, 500),
            processedAt: new Date(),
          },
        });
        await tx.creatorBalance.update({
          where: { creatorId: row.creatorId },
          data: {
            paidBalance: { decrement: row.amount },
            availableBalance: { increment: row.amount },
          },
        });
        return;
      }

      if (current.status === 'failed') return;

      await tx.creatorPayout.update({
        where: { id: row.id },
        data: {
          status: 'failed',
          failureReason: String(reason).slice(0, 500),
          processedAt: new Date(),
        },
      });

      if (current.status === 'processing' || current.status === 'pending') {
        await tx.creatorBalance.update({
          where: { creatorId: row.creatorId },
          data: { availableBalance: { increment: row.amount } },
        });
      }
    });

    return { success: true, message: `Payout marked failed (${event})` };
  }

  return { success: true, message: `Unhandled transfer event: ${event}` };
}

async function handlePaystackWebhook(prisma, { rawBody, signatureHeader, parsedBody }) {
  if (!verifyPaystackSignature(rawBody, signatureHeader)) {
    return { success: false, error: 'Invalid signature', status: 401 };
  }

  const event = parsedBody?.event;
  const data = parsedBody?.data;

  if (!event || !data) {
    return { success: false, error: 'Malformed webhook', status: 400 };
  }

  if (event === 'charge.success') {
    const reference = data.reference;
    const amountKobo = data.amount;
    const currency = data.currency || 'NGN';
    const metadata = data.metadata || {};
    const fees = data.fees || 0;

    const result = await processSuccessfulCharge(prisma, {
      reference,
      amountKobo,
      currency,
      metadata,
      processingFeeKobo: fees,
    });

    // Handled (refunded), so Paystack must not retry
    if (result.lostSale) {
      return { success: true, message: 'Drop already sold, refund started' };
    }

    if (result.alreadyProcessed) {
      return { success: true, message: 'Already processed', alreadyProcessed: true };
    }

    if (!result.purchase && result.error) {
      console.error('Webhook fulfill error:', result.error);
      return { success: false, error: result.error, status: 500 };
    }

    return {
      success: true,
      message: 'Payment fulfilled',
      purchase: result.purchase,
      physicalOrder: result.physicalOrder || null,
    };
  }

  if (event === 'charge.failed') {
    const reference = data.reference;
    if (reference) {
      await prisma.dropPurchase.updateMany({
        where: {
          OR: [{ providerReference: reference }, { idempotencyKey: reference }],
          paymentStatus: 'pending',
        },
        data: { paymentStatus: 'failed' },
      });
      try {
        await prisma.physicalOrder.updateMany({
          where: {
            OR: [{ providerReference: reference }, { idempotencyKey: reference }],
            paymentStatus: 'pending',
          },
          data: { paymentStatus: 'failed' },
        });
      } catch (e) {
        /* physical tables may not be in client yet */
      }
    }
    return { success: true, message: 'Purchase marked failed' };
  }

  if (
    event === 'transfer.success' ||
    event === 'transfer.failed' ||
    event === 'transfer.reversed'
  ) {
    return handleTransferWebhook(prisma, event, data);
  }

  return { success: true, message: `Ignored event: ${event}` };
}

async function verifyAndFulfill(prisma, reference) {
  await expireStalePendingPurchases(prisma).catch(() => 0);

  const verification = await verifyTransaction(reference);
  if (!verification || !verification.status) {
    return { success: false, error: 'Verification failed', status: 400 };
  }

  const data = verification.data;
  if (data.status !== 'success') {
    await prisma.dropPurchase.updateMany({
      where: {
        OR: [{ providerReference: reference }, { idempotencyKey: reference }],
        paymentStatus: 'pending',
      },
      data: { paymentStatus: 'failed' },
    });
    return {
      success: false,
      error: `Payment status: ${data.status}`,
      status: 400,
      paymentStatus: data.status,
    };
  }

  const result = await processSuccessfulCharge(prisma, {
    reference: data.reference,
    amountKobo: data.amount,
    currency: data.currency || 'NGN',
    metadata: data.metadata || {},
    processingFeeKobo: data.fees || 0,
  });

  if (result.success === false) {
    const error = result.error || 'Payment received, but access could not be granted';
    return { success: false, error, message: error, status: result.lostSale ? 409 : 500 };
  }

  return {
    success: true,
    alreadyProcessed: !!result.alreadyProcessed,
    purchase: result.purchase,
    physicalOrder: result.physicalOrder || null,
  };
}

module.exports = {
  verifyPaystackSignature,
  initiateCheckout,
  verifyTransaction,
  processSuccessfulCharge,
  handlePaystackWebhook,
  handleTransferWebhook,
  verifyAndFulfill,
  expireStalePendingPurchases,
  PENDING_TTL_MS,
};
