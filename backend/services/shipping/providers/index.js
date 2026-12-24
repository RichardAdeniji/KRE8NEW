const manual = require('./manual.provider');
const speedaf = require('./speedaf.provider');

function getQuoteProvider() {
  if (process.env.SPEEDAF_API_KEY || process.env.SPEEDAF_ENABLED === 'true') {
    return speedaf;
  }
  return manual;
}

function getBookingProvider() {
  return getQuoteProvider();
}

module.exports = {
  getQuoteProvider,
  getBookingProvider,
  manual,
  speedaf,
};
