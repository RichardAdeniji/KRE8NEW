/** Format kobo (integer) as Nigerian Naira display string. 0 → Free */
export function formatNaira(kobo, { showCurrency = true, freeLabel = 'Free' } = {}) {
  const amount = Number(kobo) || 0;
  if (amount <= 0) return freeLabel;
  const naira = amount / 100;
  const formatted = naira.toLocaleString('en-NG', {
    minimumFractionDigits: naira % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return showCurrency ? `₦${formatted}` : formatted;
}

/** Convert naira (user input) to kobo integer. Blank → 0 (free). */
export function nairaToKobo(naira) {
  if (naira === undefined || naira === null || naira === '') return 0;
  const n = Number(naira);
  if (Number.isNaN(n) || n < 0) return 0;
  return Math.round(n * 100);
}
