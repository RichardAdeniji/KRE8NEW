/** Format kobo (integer) as Nigerian Naira display string */
export function formatNaira(kobo, { showCurrency = true } = {}) {
  const naira = (Number(kobo) || 0) / 100;
  const formatted = naira.toLocaleString('en-NG', {
    minimumFractionDigits: naira % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return showCurrency ? `₦${formatted}` : formatted;
}

/** Convert naira (user input) to kobo integer */
export function nairaToKobo(naira) {
  return Math.round(Number(naira) * 100);
}
