jest.mock('../src/models', () => ({ SecurityAlert: { findAll: jest.fn() }, SecurityEvent: { findAll: jest.fn() }, User: {}, LoginAttempt: {}, UserSession: {}, AnomalyPrediction: {} }));
jest.mock('../src/services/aiClient', () => ({ getAiHealth: jest.fn() }));
const { SecurityAlert, SecurityEvent } = require('../src/models');
const { getThreatDistribution } = require('../src/controllers/dashboardController');

describe('dashboard threat distribution', () => {
  test('aggregates alert severities, statuses, categories and event severities', async () => {
    SecurityAlert.findAll.mockResolvedValue([
      { severity: 'critical', status: 'New', category: 'Brute force' },
      { severity: 'high', status: 'Investigating', category: 'Brute force' },
      { severity: 'low', status: 'Resolved', category: 'New device' },
    ]);
    SecurityEvent.findAll.mockResolvedValue([{ severity: 'medium', category: 'Login anomaly' }, { severity: 'high', category: 'Location change' }]);
    const res = { json: jest.fn() }, next = jest.fn();
    await getThreatDistribution({}, res, next);
    const result = res.json.mock.calls[0][0];
    expect(result.bySeverity).toEqual([{ name: 'critical', value: 1 }, { name: 'high', value: 1 }, { name: 'medium', value: 0 }, { name: 'low', value: 1 }]);
    expect(result.byStatus).toContainEqual({ name: 'Investigating', value: 1 });
    expect(result.byCategory).toContainEqual({ name: 'Brute force', value: 2 });
    expect(result.eventsBySeverity).toContainEqual({ name: 'medium', value: 1 });
    expect(next).not.toHaveBeenCalled();
  });
  test('forwards failures rather than returning partial dashboard data', async () => {
    SecurityAlert.findAll.mockRejectedValueOnce(new Error('alerts unavailable'));
    const next = jest.fn();
    await getThreatDistribution({}, { json: jest.fn() }, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'alerts unavailable' }));
  });
});