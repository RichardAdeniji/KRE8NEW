/**
 * Format kobo as Naira.
 * Pass { freeLabel: 'Free' } for Drop prices so 0 shows as Free.
 * Wallet / earnings keep ₦0 by default.
 */
export function formatNaira(kobo, { showCurrency = true, freeLabel = null } = {}) {
  const amount = Number(kobo) || 0;
  if (amount <= 0 && freeLabel != null) return freeLabel;
  const naira = amount / 100;
  const formatted = naira.toLocaleString('en-NG', {
    minimumFractionDigits: naira % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return showCurrency ? `₦${formatted}` : formatted;
}

/** Drop price helper — 0 kobo → "Free" */
export function formatDropPrice(kobo) {
  return formatNaira(kobo, { freeLabel: 'Free' });
}

/** Convert naira (user input) to kobo. Blank → 0 (free). */
export function nairaToKobo(naira) {
  if (naira === undefined || naira === null || naira === '') return 0;
  const n = Number(naira);
  if (Number.isNaN(n) || n < 0) return 0;
  return Math.round(n * 100);
}
