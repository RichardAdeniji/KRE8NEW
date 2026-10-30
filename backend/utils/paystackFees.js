/**
 * Paystack Nigeria local transaction fees (cards / USSD / transfer):
 *   1.5% + ₦100, ₦100 waived under ₦2,500, fee capped at ₦2,000.
 * Amounts are in kobo.
 *
 * Source: https://paystack.com/pricing (Nigeria local)
 */

const PERCENT = 0.015;
const FLAT_KOBO = 10000; // ₦100
const FLAT_WAIVE_UNDER_KOBO = 250000; // ₦2,500
const FEE_CAP_KOBO = 200000; // ₦2,000

/**
 * Estimate Paystack fee for a given charge amount (local rails).
 */
function estimatePaystackLocalFee(amountKobo) {
  const amount = Math.max(0, Math.round(Number(amountKobo) || 0));
  if (amount <= 0) return 0;

  const percentPart = Math.round(amount * PERCENT);
  if (amount < FLAT_WAIVE_UNDER_KOBO) {
    return Math.min(percentPart, FEE_CAP_KOBO);
  }
  return Math.min(percentPart + FLAT_KOBO, FEE_CAP_KOBO);
}

/**
 * Gross-up so that after the estimated Paystack fee, settlement ≈ listed price.
 * Buyer pays listed + fee; platform commission and creator net use the listed price.
 */
function chargeAmountForListedPrice(listedKobo) {
  const listed = Math.max(0, Math.round(Number(listedKobo) || 0));
  if (listed <= 0) return 0;

  let charge = listed;
  for (let i = 0; i < 6; i++) {
    const fee = estimatePaystackLocalFee(charge);
    const next = listed + fee;
    if (next === charge) break;
    charge = next;
  }
  return charge;
}

/**
 * Breakdown for UI / checkout metadata.
 */
function feeBreakdown(listedKobo) {
  const listedAmount = Math.max(0, Math.round(Number(listedKobo) || 0));
  const chargeAmount = chargeAmountForListedPrice(listedAmount);
  const estimatedFee = chargeAmount - listedAmount;
  return {
    listedAmount,
    estimatedFee,
    chargeAmount,
    currency: 'NGN',
  };
}

module.exports = {
  estimatePaystackLocalFee,
  chargeAmountForListedPrice,
  feeBreakdown,
  PERCENT,
  FLAT_KOBO,
  FLAT_WAIVE_UNDER_KOBO,
  FEE_CAP_KOBO,
};
