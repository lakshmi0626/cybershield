jest.mock('axios', () => ({ create: jest.fn(() => ({
  get: jest.fn(), post: jest.fn(),
})) }));
const axios = require('axios');
const client = axios.create();
const { getAiHealth, getModelStatus, detectAnomaly } = require('../src/services/aiClient');

describe('AI client resilience', () => {
  beforeEach(() => jest.clearAllMocks());
  test('returns explicit offline health when the microservice is unavailable', async () => {
    client.get.mockRejectedValueOnce(new Error('connection refused'));
    await expect(getAiHealth()).resolves.toMatchObject({
      reachable: false, status: 'offline', model_ready: false, error: 'connection refused',
    });
  });
  test('returns safe model status defaults on request failure', async () => {
    client.get.mockRejectedValueOnce(new Error('timeout'));
    await expect(getModelStatus()).resolves.toMatchObject({
      reachable: false, model_ready: false, training_samples: 0, data_source: 'unavailable',
    });
  });
  test('uses deterministic local scoring when prediction endpoint fails', async () => {
    client.post.mockRejectedValueOnce(new Error('AI service down'));
    const result = await detectAnomaly({
      failed_login_frequency_1h: 5, login_frequency_24h: 15, is_new_device: 1,
      location_change_km: 900, is_new_location: 1, hour_of_day: 23,
    });
    expect(result.model_name).toBe('IsolationForest-local-fallback');
    expect(result.normalized_risk_score).toBeGreaterThanOrEqual(65);
    expect(result.is_anomaly).toBe(true);
    expect(result.explanations.length).toBeGreaterThan(0);
  });
});