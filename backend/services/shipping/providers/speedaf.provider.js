/**
 * Speedaf provider stub — implement when API credentials + docs are available.
 */

async function getRates() {
  return {
    provider: 'SPEEDAF',
    services: [],
    error: 'Speedaf provider not configured',
    status: 501,
  };
}

async function createShipment() {
  return { success: false, error: 'Speedaf not configured', status: 501 };
}

async function trackShipment() {
  return { success: false, error: 'Speedaf not configured', status: 501 };
}

module.exports = {
  name: 'SPEEDAF',
  getRates,
  createShipment,
  trackShipment,
};
