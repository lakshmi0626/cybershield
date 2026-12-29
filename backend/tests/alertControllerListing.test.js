jest.mock('../src/models', () => ({ SecurityAlert: { findAndCountAll: jest.fn() }, SecurityEvent: {}, InvestigationNote: {}, User: {} }));
const { Op } = require('sequelize');
const { SecurityAlert } = require('../src/models');
const { listAlerts } = require('../src/controllers/alertController');

describe('security alert listing', () => {
  let req, res, next;
  beforeEach(() => { jest.clearAllMocks(); req = { query: {} }; res = { json: jest.fn() }; next = jest.fn(); SecurityAlert.findAndCountAll.mockResolvedValue({ rows: [], count: 0 }); });
  test('applies valid status, severity and category filters', async () => {
    req.query = { status: 'Investigating', severity: 'critical', category: 'Brute force' };
    await listAlerts(req, res, next);
    expect(SecurityAlert.findAndCountAll.mock.calls[0][0].where).toEqual({ status: 'Investigating', severity: 'critical', category: 'Brute force' });
  });
  test('searches supported alert fields and respects page offsets', async () => {
    req.query = { search: ' CS-ALT ', page: '3', limit: '10', sortBy: 'riskScore', sortOrder: 'ASC' };
    await listAlerts(req, res, next);
    const q = SecurityAlert.findAndCountAll.mock.calls[0][0];
    expect(q.where[Op.or]).toHaveLength(4); expect(q.where[Op.or][0].alertCode[Op.like]).toBe('%CS-ALT%');
    expect(q).toMatchObject({ limit: 10, offset: 20, order: [['riskScore', 'ASC']] });
  });
  test('falls back to a safe sort column and forwards storage errors', async () => {
    req.query.sortBy = 'passwordHash'; SecurityAlert.findAndCountAll.mockRejectedValueOnce(new Error('db down'));
    await listAlerts(req, res, next);
    expect(SecurityAlert.findAndCountAll.mock.calls[0][0].order).toEqual([['detectedAt', 'DESC']]);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'db down' }));
  });
});