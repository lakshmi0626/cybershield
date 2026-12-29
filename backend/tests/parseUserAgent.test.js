const { parseUserAgent } = require('../src/utils/parseUserAgent');

describe('User-agent parsing', () => {
  test('identifies Edge before Chrome in Chromium-based user agents', () => {
    const result = parseUserAgent('Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120.0 Edg/120.0');
    expect(result).toMatchObject({ browser: 'Edge', os: 'Windows', deviceType: 'Desktop' });
  });

  test('identifies mobile Android devices', () => {
    const result = parseUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120.0 Mobile');
    expect(result).toMatchObject({ browser: 'Chrome', os: 'Android', deviceType: 'Mobile' });
  });

  test('bounds raw user-agent storage and generates deterministic fingerprints', () => {
    const longAgent = 'x'.repeat(700);
    const first = parseUserAgent(longAgent);
    const second = parseUserAgent(longAgent);
    expect(first.userAgent).toHaveLength(500);
    expect(first.deviceFingerprint).toBe(second.deviceFingerprint);
    expect(first.deviceFingerprint).toHaveLength(16);
  });

  test('handles missing user-agent input safely', () => {
    expect(parseUserAgent()).toMatchObject({ browser: 'Unknown Browser', os: 'Unknown OS' });
  });
});
