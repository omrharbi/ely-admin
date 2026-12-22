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
