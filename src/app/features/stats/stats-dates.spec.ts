import { describe, expect, it } from 'vitest';
import { isoDay, periodFor, presetRange } from './stats-dates';

describe('stats dates', () => {
  const today = new Date(2026, 11, 24); // 24 Dec 2026, local time

  it('builds the presets in local days', () => {
    expect(presetRange('month', today)).toEqual({
      from: '2026-12-01',
      to: '2026-12-24',
      period: 'DAY',
    });
    expect(presetRange('last-month', today)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
      period: 'DAY',
    });
    expect(presetRange('30-days', today).from).toBe('2026-11-25');
    expect(presetRange('year', today)).toEqual({
      from: '2026-01-01',
      to: '2026-12-24',
      period: 'MONTH',
    });
  });

  it('picks a bar size that keeps the chart readable', () => {
    expect(periodFor('2026-12-01', '2026-12-31')).toBe('DAY');
    expect(periodFor('2026-07-01', '2026-12-31')).toBe('WEEK');
    expect(periodFor('2026-01-01', '2026-12-31')).toBe('MONTH');
  });

  it('formats a date without moving it to UTC', () => {
    expect(isoDay(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01');
  });
});
