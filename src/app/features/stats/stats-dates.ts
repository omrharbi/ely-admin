import { StatsPeriod } from './stats.api';

export type Preset = 'month' | 'last-month' | '30-days' | 'year' | 'custom';

export const PRESETS: { value: Preset; label: string }[] = [
  { value: 'month', label: 'Ce mois' },
  { value: 'last-month', label: 'Mois dernier' },
  { value: '30-days', label: '30 derniers jours' },
  { value: 'year', label: 'Cette année' },
  { value: 'custom', label: 'Dates…' },
];

/** yyyy-mm-dd in local time (the shop's day, not UTC). */
export function isoDay(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Dates of a preset, and the bar size that reads well for it. */
export function presetRange(
  preset: Exclude<Preset, 'custom'>,
  today = new Date(),
): { from: string; to: string; period: StatsPeriod } {
  const y = today.getFullYear();
  const m = today.getMonth();
  switch (preset) {
    case 'month':
      return { from: isoDay(new Date(y, m, 1)), to: isoDay(today), period: 'DAY' };
    case 'last-month':
      return { from: isoDay(new Date(y, m - 1, 1)), to: isoDay(new Date(y, m, 0)), period: 'DAY' };
    case '30-days':
      return {
        from: isoDay(new Date(y, m, today.getDate() - 29)),
        to: isoDay(today),
        period: 'DAY',
      };
    case 'year':
      return { from: isoDay(new Date(y, 0, 1)), to: isoDay(today), period: 'MONTH' };
  }
}

/** Bar size for custom dates: days up to ~2 months, weeks up to ~6 months, then months. */
export function periodFor(from: string, to: string): StatsPeriod {
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
  return days <= 62 ? 'DAY' : days <= 190 ? 'WEEK' : 'MONTH';
}
