const { parseUserAgent } = require('../src/utils/parseUserAgent');

describe('user-agent parser regression coverage', () => {
  test('prioritizes Edge over the Chromium token in its user agent', () => {
    expect(parseUserAgent('Mozilla/5.0 Chrome/120.0 Edg/120.0').browser).toBe('Edge');
  });

  test('classifies iPhone and iPad separately', () => {
    expect(parseUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile').deviceType).toBe('Mobile');
    expect(parseUserAgent('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)').deviceType).toBe('Tablet');
  });

  test('limits stored user-agent text and returns a deterministic fingerprint', () => {
    const raw = 'x'.repeat(700);
    const first = parseUserAgent(raw);
    const second = parseUserAgent(raw);
    expect(first.userAgent).toHaveLength(500);
    expect(first.deviceFingerprint).toHaveLength(16);
    expect(first.deviceFingerprint).toBe(second.deviceFingerprint);
  });

  test('handles missing and non-string values safely', () => {
    expect(parseUserAgent().browser).toBe('Unknown Browser');
    expect(parseUserAgent(123).userAgent).toBe('123');
  });
});
