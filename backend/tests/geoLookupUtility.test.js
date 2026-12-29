const { lookupIpLocation, haversineKm } = require('../src/utils/geoLookup');

describe('privacy-safe geolocation helpers', () => {
  test.each(['127.0.0.1', '10.0.0.4', '192.168.1.2', '::1', 'localhost'])(
    'maps private address %s to local network', (ip) => {
      expect(lookupIpLocation(ip)).toMatchObject({ location: 'Local Network', countryCode: 'LN' });
    }
  );
  test('uses a known city for an explicit location override', () => {
    expect(lookupIpLocation('8.8.8.8', 'Bengaluru office')).toMatchObject({
      location: 'Bengaluru office', countryCode: 'IN', lat: 12.97, lon: 77.59,
    });
  });
  test('returns deterministic approximate results for the same public IP', () => {
    expect(lookupIpLocation('8.8.8.8')).toEqual(lookupIpLocation('8.8.8.8'));
  });
  test('calculates approximate distance and handles missing coordinates', () => {
    expect(haversineKm(12.97, 77.59, 19.07, 72.87)).toBeGreaterThan(800);
    expect(haversineKm(0, 0, 12, 12)).toBe(0);
  });
});