const { lookupIpLocation, haversineKm } = require('../src/utils/geoLookup');

describe('Privacy-safe geolocation helpers', () => {
  test.each(['127.0.0.1', '10.0.0.5', '192.168.1.20', '::1', 'localhost'])(
    'maps private address %s to local network',
    (ip) => expect(lookupIpLocation(ip).location).toBe('Local Network')
  );

  test('uses an explicit known city override without making a network request', () => {
    expect(lookupIpLocation('203.0.113.10', 'Mumbai, IN')).toMatchObject({
      location: 'Mumbai, IN', countryCode: 'IN', lat: 19.07, lon: 72.87,
    });
  });

  test('returns stable lookup output for the same public IP', () => {
    expect(lookupIpLocation('203.0.113.10')).toEqual(lookupIpLocation('203.0.113.10'));
  });

  test('calculates zero for identical coordinates and a positive distance for different cities', () => {
    expect(haversineKm(12.97, 77.59, 12.97, 77.59)).toBe(0);
    expect(haversineKm(12.97, 77.59, 19.07, 72.87)).toBeGreaterThan(0);
  });
});
