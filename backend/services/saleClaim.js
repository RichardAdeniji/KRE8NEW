/**
 * One sale per Drop. The primary key on drop_sales decides who wins, so two
 * confirmations arriving together cannot both succeed. Call inside a transaction.
 */
async function claimSale(tx, dropId, holder) {
  await tx.dropSale.createMany({ data: [{ dropId, holder }], skipDuplicates: true });
  const sale = await tx.dropSale.findUnique({ where: { dropId } });
  return sale.holder === holder;
}

/** Refund a charge that bought nothing. Safe to call more than once per reference. */
async function refundCharge(prisma, { reference, dropId, buyerId, amountKobo }) {
  const { count } = await prisma.dropRefund.createMany({
    data: [{ reference, dropId, buyerId, amountKobo: Math.round(Number(amountKobo) || 0) }],
    skipDuplicates: true,
  });
  if (!count) return;
  let status = 'requested';
  try {
    const axios = require('axios');
    await axios.post(
      'https://api.paystack.co/refund',
      { transaction: reference },
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, timeout: 15000 }
    );
  } catch (err) {
    status = 'manual';
    console.error(`REFUND NEEDED for ${reference}:`, err.response?.data || err.message);
  }
  await prisma.dropRefund.update({ where: { reference }, data: { status } });
}

const LOST_SALE_MESSAGE = 'This Drop was already sold. Your payment is being refunded.';

module.exports = { claimSale, refundCharge, LOST_SALE_MESSAGE };
