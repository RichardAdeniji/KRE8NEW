/**
 * Manual shipping provider — used until Speedaf API credentials are live.
 * Rates are env-configurable presets (not live courier quotes).
 *
 * Default:
 *   Abuja / FCT ........ ₦6,500
 *   Other states ...... ₦8,500
 */

const ABUJA_ALIASES = new Set(
  ['abuja', 'fct', 'federal capital territory', 'fct abuja'].map((s) => s.toLowerCase())
);

function nairaToKobo(n) {
  return Math.round(Number(n) * 100);
}

function defaultLocalKobo() {
  const env = process.env.SHIPPING_MANUAL_LOCAL_KOBO;
  if (env != null && env !== '') return Math.max(0, parseInt(env, 10) || 0);
  return nairaToKobo(6500);
}

function defaultInterstateKobo() {
  const env = process.env.SHIPPING_MANUAL_INTERSTATE_KOBO;
  if (env != null && env !== '') return Math.max(0, parseInt(env, 10) || 0);
  return nairaToKobo(8500);
}

function isAbujaState(state) {
  const s = String(state || '').trim().toLowerCase();
  return ABUJA_ALIASES.has(s) || s.includes('abuja');
}

async function getRates({ address, packagePreset }) {
  const local = isAbujaState(address.state);
  const fee = local ? defaultLocalKobo() : defaultInterstateKobo();
  const service = {
    serviceCode: local ? 'manual_local' : 'manual_interstate',
    serviceName: local ? 'Abuja / FCT delivery' : 'Delivery to other states',
    feeKobo: fee,
    currency: 'NGN',
    etaText: local ? '2–4 business days' : '3–7 business days',
    provider: 'MANUAL',
  };
  return {
    provider: 'MANUAL',
    services: [service],
    note:
      'Preset delivery rate. Final courier booking is confirmed by KRE8 after payment.',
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
};
