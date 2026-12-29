import { describe, expect, it, afterEach } from 'vitest';
import { formatDateTime, formatRelative } from '../utils/formatters';

describe('date formatter boundary regressions', () => {
  afterEach(() => vi.useRealTimers());

  it('returns the documented placeholder for missing and invalid date-time values', () => {
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime('not-a-date')).toBe('—');
  });

  it('returns Never for an absent relative timestamp', () => {
    expect(formatRelative(null)).toBe('Never');
    expect(formatRelative('')).toBe('Never');
  });

  it('formats recent, hour-old, and day-old timestamps at their boundaries', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T12:00:00.000Z'));
    expect(formatRelative(new Date('2026-12-29T11:59:30.000Z'))).toBe('Just now');
    expect(formatRelative(new Date('2026-12-29T11:00:00.000Z'))).toBe('1h ago');
    expect(formatRelative(new Date('2026-12-28T12:00:00.000Z'))).toBe('1d ago');
  });
});
