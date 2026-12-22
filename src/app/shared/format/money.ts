const AMOUNT = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const COUNT = new Intl.NumberFormat('fr-FR');

/** 128000 → "1 280,00" (amounts are kept in cents). Plain spaces, so text never wraps oddly. */
export function formatCents(cents: number): string {
  return AMOUNT.format(cents / 100).replace(/\u202f|\u00a0/g, ' ');
}

/** 1248 → "1 248". */
export function formatCount(value: number): string {
  return COUNT.format(value).replace(/\u202f|\u00a0/g, ' ');
}

/** Profit share of revenue, "26,1 %"; null when there is no revenue. */
export function formatMargin(profitCents: number, revenueCents: number): string | null {
  if (revenueCents <= 0) {
    return null;
  }
  return `${((profitCents / revenueCents) * 100).toFixed(1).replace('.', ',')} %`;
}

/**
 * What the user typed in a price field → cents. Accepts "1280", "1 280,50", "1280.5".
 * Returns null for empty or unreadable input.
 */
export function parseMoney(text: string | null | undefined): number | null {
  const clean = (text ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  if (clean === '' || !/^\d+(\.\d{0,2})?$/.test(clean)) {
    return null;
  }
  return Math.round(Number(clean) * 100);
}

/** Cents → value for a price field: 128050 → "1280,50" (no thousands separator, easy to edit). */
export function toMoneyInput(cents: number | null | undefined): string {
  return cents == null ? '' : (cents / 100).toFixed(2).replace('.', ',');
}
