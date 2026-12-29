const crypto = require('crypto');

const parseUserAgent = (ua = '') => {
  const raw = String(ua || 'Unknown');
  let browser = 'Unknown Browser';
  let os = 'Unknown OS';
  let deviceType = 'Desktop';

  if (/Edg\//i.test(raw)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(raw)) browser = 'Opera';
  else if (/Chrome\//i.test(raw)) browser = 'Chrome';
  else if (/Firefox\//i.test(raw)) browser = 'Firefox';
  else if (/Safari\//i.test(raw)) browser = 'Safari';
  else if (/Postman|curl|axios|Supertest/i.test(raw)) browser = 'API Client';

  if (/Windows NT/i.test(raw)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(raw)) os = 'macOS';
  else if (/Android/i.test(raw)) os = 'Android';
  else if (/iPhone|iPad|iOS/i.test(raw)) os = 'iOS';
  else if (/Linux/i.test(raw)) os = 'Linux';

  if (/Mobile|iPhone|Android/i.test(raw) && !/iPad|Tablet/i.test(raw)) deviceType = 'Mobile';
  else if (/iPad|Tablet/i.test(raw)) deviceType = 'Tablet';

  const deviceFingerprint = crypto
    .createHash('sha256')
    .update(`${browser}|${os}|${deviceType}`)
    .digest('hex')
    .slice(0, 16);

  return { userAgent: raw.slice(0, 500), browser, os, deviceType, deviceFingerprint };
};

module.exports = { parseUserAgent };
