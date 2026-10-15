/**
 * KRE8 Drops — Paystack payment service
 *
 * Flow:
 * 1. initiateCheckout → create pending Purchase + call Paystack initialize
 * 2. Paystack redirects / fires webhook
 * 3. handlePaystackWebhook → verify signature → fulfillSuccessfulPayment
 *
 * Access is NEVER granted from the success-page redirect alone.
 */

const crypto = require('crypto');
const axios = require('axios');
const { randomUUID } = require('crypto');
const { isDropOnSale } = require('./dropService');
const { hasEntitlement, fulfillSuccessfulPayment } = require('./entitlementService');

const PAYSTACK_BASE = 'https://api.paystack.co';

function getSecretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured');
  }
  return key;
}

/**
 * Verify Paystack webhook signature (x-paystack-signature).
 * Must use the raw body string.
 */
function verifyPaystackSignature(rawBody, signatureHeader) {
  if (!signatureHeader || !rawBody) return false;
  const hash = crypto
    .createHmac('sha512', getSecretKey())
    .update(rawBody)
    .digest('hex');
  return hash === signatureHeader;
}

/**
 * Initiate a Paystack transaction for a Drop.
 * Creates a pending DropPurchase first so we have an idempotency key.
 */
async function initiateCheckout(prisma, { dropId, buyerId, buyerEmail, callbackUrl }) {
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

  // Reuse existing pending purchase for same buyer+drop if still open
  let purchase = await prisma.dropPurchase.findFirst({
    where: {
      dropId,
      buyerId,
      paymentStatus: 'pending',
    },
  });

  const idempotencyKey = purchase?.idempotencyKey || `drop_${dropId}_${buyerId}_${randomUUID().slice(0, 8)}`;

  if (!purchase) {
    purchase = await prisma.dropPurchase.create({
      data: {
        dropId,
        buyerId,
        amount: drop.price, // already kobo
        currency: drop.currency || 'NGN',
        paymentStatus: 'pending',
        provider: 'paystack',
        idempotencyKey,
      },
    });
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://kre8.ng';
  const finalCallback =
    callbackUrl ||
    `${frontendUrl}/drops/${drop.slug || drop.id}/success?reference={reference}`;

  // Paystack expects amount in kobo for NGN
  const payload = {
    email: buyerEmail,
    amount: drop.price,
    currency: drop.currency || 'NGN',
    reference: idempotencyKey,
    callback_url: finalCallback.replace('{reference}', idempotencyKey),
    metadata: {
      dropId,
      buyerId,
      purchaseId: purchase.id,
      dropTitle: drop.title,
      custom_fields: [
        { display_name: 'Drop', variable_name: 'drop_title', value: drop.title },
        { display_name: 'Purchase ID', variable_name: 'purchase_id', value: purchase.id },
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
      return {
        success: false,
        error: data.message || 'Failed to initialize payment',
        status: 502,
      };
    }

    // Store Paystack reference if different
    await prisma.dropPurchase.update({
      where: { id: purchase.id },
      data: {
        providerReference: data.data.reference || idempotencyKey,
      },
    });

    return {
      success: true,
      authorizationUrl: data.data.authorization_url,
      accessCode: data.data.access_code,
      reference: data.data.reference || idempotencyKey,
      purchaseId: purchase.id,
      amount: drop.price,
      currency: drop.currency || 'NGN',
    };
  } catch (err) {
    console.error('Paystack initialize error:', err.response?.data || err.message);
    return {
      success: false,
      error: err.response?.data?.message || 'Payment provider error',
      status: 502,
    };
  }
}

/**
 * Verify a transaction with Paystack (server-side fallback / success page).
 */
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

/**
 * Process a successful payment (from webhook or verify endpoint).
 * Idempotent via fulfillSuccessfulPayment.
 */
async function processSuccessfulCharge(prisma, {
  reference,
  amountKobo,
  currency = 'NGN',
  metadata = {},
  processingFeeKobo = 0,
}) {
  const dropId = metadata.dropId;
  const buyerId = metadata.buyerId;
  const purchaseId = metadata.purchaseId;

  if (!dropId || !buyerId) {
    // Try to recover from our pending purchase by reference / idempotencyKey
    const existing = await prisma.dropPurchase.findFirst({
      where: {
        OR: [{ providerReference: reference }, { idempotencyKey: reference }],
      },
    });
    if (!existing) {
      return { success: false, error: 'Cannot map payment to a Drop purchase' };
    }
    return fulfillSuccessfulPayment(prisma, {
      dropId: existing.dropId,
      buyerId: existing.buyerId,
      amountKobo: amountKobo || existing.amount,
      currency: currency || existing.currency,
      providerReference: reference,
      idempotencyKey: existing.idempotencyKey,
      processingFeeKobo,
    });
  }

  // Prefer the idempotency key we stored
  let idempotencyKey = reference;
  if (purchaseId) {
    const p = await prisma.dropPurchase.findUnique({ where: { id: purchaseId } });
    if (p) idempotencyKey = p.idempotencyKey;
  }

  return fulfillSuccessfulPayment(prisma, {
    dropId,
    buyerId,
    amountKobo,
    currency,
    providerReference: reference,
    idempotencyKey,
    processingFeeKobo,
  });
}

/**
 * Handle incoming Paystack webhook event.
 * Caller must pass the raw body string for signature verification.
 */
async function handlePaystackWebhook(prisma, { rawBody, signatureHeader, parsedBody }) {
  if (!verifyPaystackSignature(rawBody, signatureHeader)) {
    return { success: false, error: 'Invalid signature', status: 401 };
  }

  const event = parsedBody?.event;
  const data = parsedBody?.data;

  if (!event || !data) {
    return { success: false, error: 'Malformed webhook', status: 400 };
  }

  // Only care about successful charges for now
  if (event === 'charge.success') {
    const reference = data.reference;
    const amountKobo = data.amount; // Paystack sends kobo
    const currency = data.currency || 'NGN';
    const metadata = data.metadata || {};

    // fees if available
    const fees = data.fees || 0;

    const result = await processSuccessfulCharge(prisma, {
      reference,
      amountKobo,
      currency,
      metadata,
      processingFeeKobo: fees,
    });

    if (result.alreadyProcessed) {
      return { success: true, message: 'Already processed', alreadyProcessed: true };
    }

    if (!result.purchase && result.error) {
      console.error('Webhook fulfill error:', result.error);
      return { success: false, error: result.error, status: 500 };
    }

    return { success: true, message: 'Payment fulfilled', purchase: result.purchase };
  }

  // Ignore other events gracefully
  return { success: true, message: `Ignored event: ${event}` };
}

/**
 * Client-side success-page verification fallback.
 * Still relies on Paystack API, not the redirect alone.
 */
async function verifyAndFulfill(prisma, reference) {
  const verification = await verifyTransaction(reference);
  if (!verification || !verification.status) {
    return { success: false, error: 'Verification failed', status: 400 };
  }

  const data = verification.data;
  if (data.status !== 'success') {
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

  return {
    success: true,
    alreadyProcessed: !!result.alreadyProcessed,
    purchase: result.purchase,
  };
}

module.exports = {
  verifyPaystackSignature,
  initiateCheckout,
  verifyTransaction,
  processSuccessfulCharge,
  handlePaystackWebhook,
  verifyAndFulfill,
};
