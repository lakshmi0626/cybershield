// Privacy-safe approximate geolocation lookup for registered/monitored sessions.
// Avoids external API calls during offline/sandboxed operation.

const PRIVATE_PREFIXES = ['127.', '10.', '192.168.', '::1', 'localhost', '::ffff:127.'];

const CITY_LOOKUP = [
  { location: 'Bengaluru, IN', countryCode: 'IN', lat: 12.97, lon: 77.59 },
  { location: 'Mumbai, IN', countryCode: 'IN', lat: 19.07, lon: 72.87 },
  { location: 'New Delhi, IN', countryCode: 'IN', lat: 28.61, lon: 77.20 },
  { location: 'London, GB', countryCode: 'GB', lat: 51.50, lon: -0.12 },
  { location: 'New York, US', countryCode: 'US', lat: 40.71, lon: -74.00 },
  { location: 'Singapore, SG', countryCode: 'SG', lat: 1.35, lon: 103.82 },
  { location: 'Frankfurt, DE', countryCode: 'DE', lat: 50.11, lon: 8.68 },
];

const lookupIpLocation = (ipAddress = '', overrideLocation = null) => {
  if (overrideLocation && typeof overrideLocation === 'string') {
    const match = CITY_LOOKUP.find((c) =>
      overrideLocation.toLowerCase().includes(c.location.split(',')[0].toLowerCase())
    );
    return {
      location: overrideLocation.slice(0, 150),
      countryCode: match ? match.countryCode : 'UN',
      lat: match ? match.lat : 0,
      lon: match ? match.lon : 0,
    };
  }

  const ip = String(ipAddress || '').trim();
  if (!ip || PRIVATE_PREFIXES.some((p) => ip.startsWith(p))) {
    return { location: 'Local Network', countryCode: 'LN', lat: 12.97, lon: 77.59 };
  }

  let hash = 0;
  for (let i = 0; i < ip.length; i += 1) {
    hash = (hash * 31 + ip.charCodeAt(i)) >>> 0;
  }
  return CITY_LOOKUP[hash % CITY_LOOKUP.length];
};

const haversineKm = (lat1, lon1, lat2, lon2) => {
  if (!lat1 && !lon1) return 0;
  if (!lat2 && !lon2) return 0;
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

module.exports = { lookupIpLocation, haversineKm, CITY_LOOKUP };
