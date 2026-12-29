const request = require('supertest');
const app = require('../src/app');

describe('Authentication request validation', () => {
  test('rejects registration with an invalid email and short password', async () => {
    const response = await request(app).post('/api/auth/register').send({
      username: 'valid.user', email: 'not-an-email', password: 'short', fullName: 'Valid User',
    });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('rejects login when identifier and password are missing', async () => {
    const response = await request(app).post('/api/auth/login').send({});
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('rejects malformed forgot-password email', async () => {
    const response = await request(app).post('/api/auth/forgot-password').send({ email: 'bad-address' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
