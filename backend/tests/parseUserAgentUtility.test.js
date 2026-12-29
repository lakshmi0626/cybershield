const { parseUserAgent } = require('../src/utils/parseUserAgent');

describe('parseUserAgent', () => {
  test.each([
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36', 'Chrome', 'Windows', 'Desktop'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1', 'Safari', 'iOS', 'Mobile'],
    ['Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/119.0 Mobile Safari/537.36', 'Chrome', 'Android', 'Mobile'],
    ['curl/8.0.1', 'API Client', 'Unknown OS', 'Desktop'],
  ])('classifies browser, OS and device for %s', (ua, browser, os, deviceType) => {
    expect(parseUserAgent(ua)).toMatchObject({ browser, os, deviceType });
  });
  test('produces a stable short fingerprint for equivalent device classes', () => {
    const first = parseUserAgent('Chrome/120 Windows NT 10.0');
    const second = parseUserAgent('Chrome/121 Windows NT 11.0');
    expect(first.deviceFingerprint).toBe(second.deviceFingerprint);
    expect(first.deviceFingerprint).toHaveLength(16);
  });
  test('bounds stored raw user-agent text', () => {
    expect(parseUserAgent('x'.repeat(700)).userAgent).toHaveLength(500);
  });
});