/**
 * Manual shipping provider — used until Speedaf API credentials are live.
 * Flat delivery fee for all destinations (product rule): ₦5,000.
 * Override with SHIPPING_MANUAL_FLAT_KOBO if needed.
 */

const ABUJA_ALIASES = new Set(
  ['abuja', 'fct', 'federal capital territory', 'fct abuja'].map((s) => s.toLowerCase())
);

/** Flat delivery fee in kobo — ₦5,000 */
const FLAT_DELIVERY_FEE_KOBO = 500000;

function nairaToKobo(n) {
  return Math.round(Number(n) * 100);
}

function flatDeliveryKobo() {
  const env = process.env.SHIPPING_MANUAL_FLAT_KOBO;
  if (env != null && env !== '') return Math.max(0, parseInt(env, 10) || 0);
  return FLAT_DELIVERY_FEE_KOBO;
}

/** @deprecated kept for callers that still branch local vs interstate */
function defaultLocalKobo() {
  return flatDeliveryKobo();
}

/** @deprecated kept for callers that still branch local vs interstate */
function defaultInterstateKobo() {
  return flatDeliveryKobo();
}

function isAbujaState(state) {
  const s = String(state || '').trim().toLowerCase();
  return ABUJA_ALIASES.has(s) || s.includes('abuja');
}

async function getRates({ address, packagePreset }) {
  const local = isAbujaState(address && address.state);
  const fee = flatDeliveryKobo();
  const service = {
    serviceCode: 'manual_flat',
    serviceName: 'Flat delivery (Nigeria)',
    feeKobo: fee,
    currency: 'NGN',
    etaText: local ? '2–4 business days' : '3–7 business days',
    provider: 'MANUAL',
  };
  return {
    provider: 'MANUAL',
    services: [service],
    note: 'Flat ₦5,000 delivery fee nationwide. Final courier booking is confirmed by KRE8 after payment.',
    package: {
      code: packagePreset.code,
      lengthCm: packagePreset.packageLengthCm,
      widthCm: packagePreset.packageWidthCm,
      heightCm: packagePreset.packageHeightCm,
      weightKg: packagePreset.packageWeightKg,
    },
  };
}

async function createShipment() {
  return {
    success: false,
    error: 'Speedaf API not connected yet. Use admin manual dispatch.',
    status: 501,
  };
}

async function trackShipment() {
  return { success: false, error: 'Tracking unavailable until Speedaf is connected', status: 501 };
}

module.exports = {
  name: 'MANUAL',
  getRates,
  createShipment,
  trackShipment,
  isAbujaState,
  defaultLocalKobo,
  defaultInterstateKobo,
  flatDeliveryKobo,
  FLAT_DELIVERY_FEE_KOBO,
};
