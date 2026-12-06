/// <reference types="jest" />
import {
  addDaysToLocalDate,
  diffCalendarDays,
  formatDuration,
  getLocalDateString,
  getMondayToSundayRange,
  getRollingDateRange,
  isFutureLocalDate,
  isWithinEditWindow,
} from '../date';
import { formatNutrition, formatWeight, parseNullableDecimal } from '../format';
import { generateUuid } from '../uuid';

describe('UUIDv4 helper', () => {
  it('generates valid unique UUIDv4 strings', () => {
    const a = generateUuid();
    const b = generateUuid();
    const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    expect(a).toMatch(uuidV4Regex);
    expect(b).toMatch(uuidV4Regex);
    expect(a).not.toBe(b);
  });
});

describe('Date helpers & 7-day edit window', () => {
  it('formats YYYY-MM-DD in local timezone', () => {
    const date = new Date(2026, 10, 22, 23, 55, 0);
    expect(getLocalDateString(date)).toBe('2026-11-22');
  });

  it('allows editing today and up to 7 calendar days back, locks day 8+', () => {
    const today = '2026-12-03';
    expect(isWithinEditWindow('2026-12-03', today)).toBe(true);
    expect(isWithinEditWindow('2026-11-26', today)).toBe(true); // 7 days ago
    expect(isWithinEditWindow('2026-11-25', today)).toBe(false); // 8 days ago -> read-only
    expect(isWithinEditWindow('2026-12-04', today)).toBe(false); // future
    expect(isFutureLocalDate('2026-12-04', today)).toBe(true);
    expect(diffCalendarDays('2026-11-26', today)).toBe(7);
  });

  it('computes Monday-to-Sunday range across month boundaries and Sunday anchors', () => {
    const range = getMondayToSundayRange('2026-12-03'); // Thursday
    expect(range.start).toBe('2026-11-30');
    expect(range.end).toBe('2026-12-06');
    expect(range.dates).toHaveLength(7);

    const sundayRange = getMondayToSundayRange('2026-12-06');
    expect(sundayRange.start).toBe('2026-11-30');
    expect(sundayRange.end).toBe('2026-12-06');
  });

  it('adds days cleanly and formats duration', () => {
    expect(addDaysToLocalDate('2026-11-30', 2)).toBe('2026-12-02');
    expect(formatDuration(430)).toBe('7j 10m');
    expect(formatDuration(45)).toBe('45m');
  });

  it('builds ascending rolling date range ending on target date', () => {
    const dates = getRollingDateRange('2026-12-03', 7);
    expect(dates).toEqual([
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
  });
});

describe('Format and numeric parser helpers', () => {
  it('formats weights with Indonesian decimal comma only when fractional', () => {
    expect(formatWeight(60)).toBe('60');
    expect(formatWeight(62.5)).toBe('62,5');
  });

  it('parses nullable decimals safely distinguishing empty vs invalid input', () => {
    expect(parseNullableDecimal('  ')).toBeNull();
    expect(parseNullableDecimal('0')).toBe(0);
    expect(parseNullableDecimal('72,5')).toBe(72.5);
    expect(Number.isNaN(parseNullableDecimal('-5'))).toBe(true);
    expect(Number.isNaN(parseNullableDecimal('abc'))).toBe(true);
  });

  it('formats nutrition without inventing values for null or non-finite input', () => {
    expect(formatNutrition(null)).toBe('');
    expect(formatNutrition(undefined)).toBe('');
    expect(formatNutrition(Number.NaN)).toBe('');
    expect(formatNutrition(0)).toBe('0');
    expect(formatNutrition(39.66)).toBe('39,66');
    expect(formatNutrition(39.666)).toBe('39,67');
  });
});
