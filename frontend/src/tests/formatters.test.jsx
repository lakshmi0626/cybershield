import { describe, expect, it, vi, afterEach } from 'vitest';
import { ALERT_STATUSES, ROLE_LABELS, SEVERITIES, formatDateTime, formatRelative, riskBand } from '../utils/formatters';

afterEach(() => vi.restoreAllMocks());

describe('CyberShield display formatters', () => {
  it('exposes supported roles, alert statuses, and severity levels', () => {
    expect(ROLE_LABELS.security_analyst).toBe('Security Analyst');
    expect(ALERT_STATUSES).toEqual(['New', 'Investigating', 'Resolved', 'False Positive']);
    expect(SEVERITIES).toEqual(['critical', 'high', 'medium', 'low']);
  });

  it('returns a placeholder for missing or invalid dates', () => {
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime('not-a-date')).toBe('—');
    expect(formatRelative(null)).toBe('Never');
  });

  it('formats relative time across minute, hour, and day ranges', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T12:00:00Z'));
    expect(formatRelative('2026-12-29T11:59:30Z')).toBe('Just now');
    expect(formatRelative('2026-12-29T11:00:00Z')).toBe('1h ago');
    expect(formatRelative('2026-12-27T12:00:00Z')).toBe('2d ago');
    vi.useRealTimers();
  });

  it('maps score boundaries to the expected risk bands', () => {
    expect(riskBand(29).label).toBe('Low');
    expect(riskBand(30).label).toBe('Medium');
    expect(riskBand(69).label).toBe('Medium');
    expect(riskBand(70).label).toBe('High');
  });
});
