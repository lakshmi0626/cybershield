const request = require('supertest');
const app = require('../src/app');

describe('Alert API access validation', () => {
  test('requires authentication before alert status can be updated', async () => {
    const response = await request(app)
      .patch('/api/alerts/not-a-real-id/status')
      .send({ status: 'Investigating' });
    expect(response.status).toBe(401);
  });

  test('requires authentication before alert notes can be created', async () => {
    const response = await request(app)
      .post('/api/alerts/not-a-real-id/notes')
      .send({ content: 'Review login evidence' });
    expect(response.status).toBe(401);
  });
});
