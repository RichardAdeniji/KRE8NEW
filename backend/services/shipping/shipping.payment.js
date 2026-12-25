/**
 * Paystack init for physical (framed print) orders.
 */
const axios = require('axios');

const PAYSTACK_BASE = 'https://api.paystack.co';

function getPaystackSecret() {
  return process.env.PAYSTACK_SECRET_KEY || process.env.PAYSTACK_SECRET || '';
}

async function initiatePhysicalPayment(prisma, { orderId, buyerId, buyerEmail, callbackUrl }) {
  const secret = getPaystackSecret();
  if (!secret) {
    return { success: false, error: 'Paystack is not configured', status: 503 };
  }
  if (!buyerEmail) {
    return { success: false, error: 'A valid email is required to pay', status: 400 };
  }

  const order = await prisma.physicalOrder.findUnique({
    where: { id: orderId },
    include: { drop: { select: { id: true, title: true, slug: true } } },
  });
  if (!order) return { success: false, error: 'Order not found', status: 404 };
  if (order.buyerId !== buyerId) {
    return { success: false, error: 'Not authorized', status: 403 };
  }
  if (order.paymentStatus === 'paid') {
    return { success: false, error: 'Order already paid', status: 400 };
  }
  if (order.status !== 'pending_payment' && order.paymentStatus !== 'pending') {
    return { success: false, error: 'Order is not awaiting payment', status: 400 };
  }

  const amount = Math.round(Number(order.totalKobo) || 0);
  if (amount < 100) {
    return { success: false, error: 'Invalid order total', status: 400 };
  }

  const frontendUrl = process.env.FRONTEND_URL || 'https://kre8.ng';
  const reference = order.idempotencyKey || `phys_${order.id}`;
  const dropSlug = (order.drop && (order.drop.slug || order.drop.id)) || order.dropId;
  const finalCallback =
    callbackUrl ||
    `${frontendUrl}/checkout/physical/${dropSlug}/success?reference={reference}`;

  const payload = {
    email: buyerEmail,
    amount,
    currency: order.currency || 'NGN',
    reference,
    callback_url: String(finalCallback).replace('{reference}', reference),
    metadata: {
      type: 'physical_order',
      physicalOrderId: order.id,
      dropId: order.dropId,
      buyerId: order.buyerId,
      orderNumber: order.orderNumber,
      custom_fields: [
        { display_name: 'Order', variable_name: 'order_number', value: order.orderNumber },
        {
          display_name: 'Drop',
          variable_name: 'drop_title',
          value: (order.drop && order.drop.title) || order.dropId,
        },
      ],
    },
  };

  try {
    const response = await axios.post(`${PAYSTACK_BASE}/transaction/initialize`, payload, {
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    });
    const data = response.data;
    if (!data.status || !data.data) {
      return {
        success: false,
        error: (data && data.message) || 'Failed to initialize payment',
        status: 502,
      };
    }

    await prisma.physicalOrder.update({
      where: { id: order.id },
      data: {
        provider: 'paystack',
        providerReference: data.data.reference || reference,
      },
    });

    return {
      success: true,
      authorizationUrl: data.data.authorization_url,
      accessCode: data.data.access_code,
      reference: data.data.reference || reference,
      order,
    };
  } catch (err) {
    console.error('Physical Paystack initialize error:', err.response?.data || err.message);
    return {
      success: false,
      error:
        (err.response && err.response.data && err.response.data.message) || 'Payment init failed',
      status: 502,
    };
  }
}

module.exports = { initiatePhysicalPayment };
