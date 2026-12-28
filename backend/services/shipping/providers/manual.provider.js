/**
 * Manual shipping provider — used until Speedaf API credentials are live.
 * Delivery fee depends on destination (revealed only after address):
 *   Abuja / FCT → ₦5,000
 *   Near states → ₦7,000
 *   Rest of Nigeria → ₦8,000
 */

const ABUJA_ALIASES = new Set(
  ['abuja', 'fct', 'federal capital territory', 'fct abuja'].map((s) => s.toLowerCase())
);

/** States treated as "near Abuja" (₦7,000). */
const NEAR_STATES = new Set(
  [
    'niger',
    'nasarawa',
    'kogi',
    'kaduna',
    'plateau',
    'benue',
    'kwara',
  ].map((s) => s.toLowerCase())
);

const ABUJA_FEE_KOBO = 500000; // ₦5,000
const NEAR_FEE_KOBO = 700000; // ₦7,000
const FAR_FEE_KOBO = 800000; // ₦8,000

/** @deprecated alias — default / Abuja band for older callers */
const FLAT_DELIVERY_FEE_KOBO = ABUJA_FEE_KOBO;

function nairaToKobo(n) {
  return Math.round(Number(n) * 100);
}

function isAbujaState(state) {
  const s = String(state || '').trim().toLowerCase();
  return ABUJA_ALIASES.has(s) || s.includes('abuja') || s === 'fct';
}

function isNearState(state) {
  const s = String(state || '').trim().toLowerCase();
  if (!s) return false;
  if (NEAR_STATES.has(s)) return true;
  for (const n of NEAR_STATES) {
    if (s.includes(n)) return true;
  }
  return false;
}

/**
 * Resolve delivery fee in kobo from address state.
 * Must only be called after the buyer has entered an address.
 */
function deliveryFeeKoboForState(state) {
  if (isAbujaState(state)) return ABUJA_FEE_KOBO;
  if (isNearState(state)) return NEAR_FEE_KOBO;
  return FAR_FEE_KOBO;
}

function defaultLocalKobo() {
  return ABUJA_FEE_KOBO;
}

function defaultInterstateKobo() {
  return FAR_FEE_KOBO;
}

/** @deprecated use deliveryFeeKoboForState */
function flatDeliveryKobo() {
  const env = process.env.SHIPPING_MANUAL_FLAT_KOBO;
  if (env != null && env !== '') return Math.max(0, parseInt(env, 10) || 0);
  return ABUJA_FEE_KOBO;
}

async function getRates({ address, packagePreset }) {
  const state = address && address.state;
  const local = isAbujaState(state);
  const near = !local && isNearState(state);
  const fee = deliveryFeeKoboForState(state);
  let bandLabel = 'Nationwide';
  let serviceName = 'Delivery (Nigeria)';
  if (local) {
    bandLabel = 'Abuja / FCT';
    serviceName = 'Delivery within Abuja';
  } else if (near) {
    bandLabel = 'Near Abuja';
    serviceName = 'Delivery (near Abuja)';
  } else {
    bandLabel = 'Interstate';
    serviceName = 'Delivery (interstate)';
  }
  const feeNaira = Math.round(fee / 100);
  const service = {
    serviceCode: local ? 'manual_abuja' : near ? 'manual_near' : 'manual_far',
    serviceName,
    feeKobo: fee,
    currency: 'NGN',
    etaText: local ? '2–4 business days' : '3–5 calendar days',
    provider: 'MANUAL',
  };
  return {
    provider: 'MANUAL',
    services: [service],
    note:
      'Delivery fee for ' +
      bandLabel +
      ': ₦' +
      feeNaira.toLocaleString('en-NG') +
      '. Standard delivery 3–5 calendar days after payment and complete address. Final courier booking is confirmed by KRE8 after payment.',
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
  isNearState,
  deliveryFeeKoboForState,
  defaultLocalKobo,
  defaultInterstateKobo,
  flatDeliveryKobo,
  FLAT_DELIVERY_FEE_KOBO,
  ABUJA_FEE_KOBO,
  NEAR_FEE_KOBO,
  FAR_FEE_KOBO,
};
