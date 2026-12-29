jest.mock('../src/config/env', () => ({ ai: { serviceUrl: 'http://ai.test', timeoutMs: 1000 } }));
jest.mock('axios', () => {
  const client = { get: jest.fn(), post: jest.fn() };
  return { create: jest.fn(() => client), __client: client };
});
const axios = require('axios');
const client = axios.__client;
const { getAiHealth, getModelStatus, detectAnomaly } = require('../src/services/aiClient');

describe('AI service client resilience', () => {
  beforeEach(() => jest.clearAllMocks());

  test('returns the health payload when the AI service is reachable', async () => {
    client.get.mockResolvedValueOnce({ data: { status: 'ok', model_ready: true } });
    await expect(getAiHealth()).resolves.toEqual({ reachable: true, status: 'ok', model_ready: true });
  });

  test('returns a safe offline status when health endpoint fails', async () => {
    client.get.mockRejectedValueOnce(new Error('connection refused'));
    await expect(getAiHealth()).resolves.toMatchObject({
      reachable: false, status: 'offline', model_ready: false, error: 'connection refused',
    });
  });

  test('uses deterministic local fallback when prediction endpoint is unavailable', async () => {
    client.post.mockRejectedValueOnce(new Error('timeout'));
    const result = await detectAnomaly({
      failed_login_frequency_1h: 8, login_frequency_24h: 20, is_new_device: 1,
      location_change_km: 1200, is_new_location: 1, hour_of_day: 2,
    });
    expect(result.model_name).toBe('IsolationForest-local-fallback');
    expect(result.normalized_risk_score).toBe(100);
    expect(result.is_anomaly).toBe(true);
    expect(result.explanations.length).toBeGreaterThan(0);
  });

  test('returns model status fallback when status endpoint is unavailable', async () => {
    client.get.mockRejectedValueOnce(new Error('offline'));
    await expect(getModelStatus()).resolves.toMatchObject({
      reachable: false, model_ready: false, training_samples: 0, data_source: 'unavailable',
    });
  });
});
