const { Op } = require('sequelize');
jest.mock('../src/models', () => ({ SecurityEvent: { findAndCountAll: jest.fn() }, User: {} }));
const { SecurityEvent } = require('../src/models');
const { listSecurityEvents } = require('../src/controllers/securityEventController');

describe('security event listing', () => {
  let req, res, next;
  beforeEach(() => {
    jest.clearAllMocks();
    req = { query: {} }; res = { json: jest.fn() }; next = jest.fn();
    SecurityEvent.findAndCountAll.mockResolvedValue({ rows: [{ id: 'event-1' }], count: 1 });
  });
  test('uses newest-first ordering and default pagination', async () => {
    await listSecurityEvents(req, res, next);
    expect(SecurityEvent.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
      limit: 20, offset: 0, order: [['createdAt', 'DESC']],
    }));
    expect(res.json.mock.calls[0][0].data).toEqual([{ id: 'event-1' }]);
  });
  test('combines severity, category, trimmed search and page filters', async () => {
    req.query = { severity: 'critical', category: 'Authentication', search: '  brute force ', page: '2', limit: '5' };
    await listSecurityEvents(req, res, next);
    const query = SecurityEvent.findAndCountAll.mock.calls[0][0];
    expect(query.where).toMatchObject({ severity: 'critical', category: 'Authentication' });
    expect(query.where[Op.or]).toHaveLength(4);
    expect(query.where[Op.or][0].title[Op.like]).toBe('%brute force%');
    expect(query).toMatchObject({ limit: 5, offset: 5 });
  });
  test('ignores unsupported severity filters and forwards database errors', async () => {
    req.query.severity = 'urgent';
    SecurityEvent.findAndCountAll.mockRejectedValueOnce(new Error('query failed'));
    await listSecurityEvents(req, res, next);
    expect(SecurityEvent.findAndCountAll.mock.calls[0][0].where).toEqual({});
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'query failed' }));
  });
});