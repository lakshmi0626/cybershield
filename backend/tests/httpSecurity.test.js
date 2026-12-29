const request = require('supertest');
const app = require('../src/app');

describe('HTTP security baseline', () => {
  test('sets standard Helmet security headers on API responses', async () => {
    const response = await request(app).get('/api/health');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBeDefined();
    expect(response.headers['content-security-policy']).toBeDefined();
  });

  test('does not grant CORS access to an unconfigured origin', async () => {
    const response = await request(app).get('/api/health').set('Origin', 'https://untrusted.example');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('returns a structured not-found response for unknown API paths', async () => {
    const response = await request(app).get('/api/not-a-real-endpoint');
    expect(response.status).toBe(404);
    expect(response.body.error).toBeDefined();
  });
});
