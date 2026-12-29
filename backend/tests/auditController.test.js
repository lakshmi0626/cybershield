jest.mock('../src/models', () => ({ AuditLog: { findAndCountAll: jest.fn() } }));
const { Op } = require('sequelize');
const { AuditLog } = require('../src/models');
const { listAuditLogs } = require('../src/controllers/auditController');

describe('Audit log controller', () => {
  let req, res, next;
  beforeEach(() => {
    jest.clearAllMocks();
    req = { query: {} };
    res = { json: jest.fn() };
    next = jest.fn();
    AuditLog.findAndCountAll.mockResolvedValue({ rows: [{ id: 'log-1' }], count: 1 });
  });

  test('returns newest audit logs with the default page size', async () => {
    await listAuditLogs(req, res, next);
    expect(AuditLog.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
      limit: 25, offset: 0, order: [['createdAt', 'DESC']],
    }));
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      data: [{ id: 'log-1' }],
      pagination: expect.objectContaining({ page: 1, limit: 25, total: 1 }),
    }));
  });

  test('combines action, resource type, search, and pagination filters', async () => {
    req.query = { action: 'LOGIN_FAILED', resourceType: 'user', search: '  analyst  ', page: '3', limit: '10' };
    await listAuditLogs(req, res, next);
    const query = AuditLog.findAndCountAll.mock.calls[0][0];
    expect(query.where).toMatchObject({ action: 'LOGIN_FAILED', resourceType: 'user' });
    expect(query.where[Op.or]).toHaveLength(4);
    expect(query.where[Op.or][0].actorUsername[Op.like]).toBe('%analyst%');
    expect(query).toMatchObject({ limit: 10, offset: 20 });
  });

  test('forwards storage errors to Express error middleware', async () => {
    AuditLog.findAndCountAll.mockRejectedValueOnce(new Error('audit database unavailable'));
    await listAuditLogs(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'audit database unavailable' }));
  });
});
