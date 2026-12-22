import { describe, expect, it } from 'vitest';
import { formatCents, formatCount, formatMargin } from './money';
import { relativeTime } from './relative-time';

describe('money', () => {
  it('formats cents the French way with plain spaces', () => {
    expect(formatCents(128000)).toBe('1 280,00');
    expect(formatCents(5)).toBe('0,05');
    expect(formatCount(1248)).toBe('1 248');
  });

  it('gives the margin, or nothing without revenue', () => {
    expect(formatMargin(481500, 1845000)).toBe('26,1 %');
    expect(formatMargin(0, 0)).toBeNull();
  });
});

describe('relativeTime', () => {
  const now = Date.parse('2026-12-22T20:00:00Z');
  const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

  it('reads like a person', () => {
    expect(relativeTime(at(0), now)).toBe("à l'instant");
    expect(relativeTime(at(5), now)).toBe('il y a 5 min');
    expect(relativeTime(at(180), now)).toBe('il y a 3 h');
    expect(relativeTime(at(60 * 30), now)).toMatch(/^hier à \d\d:\d\d$/);
    expect(relativeTime(at(60 * 72), now)).toBe('19/12/2026');
  });
});
