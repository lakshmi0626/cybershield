const { Op } = require('sequelize');
jest.mock('../src/models', () => ({ LoginAttempt: { findAndCountAll: jest.fn(), findByPk: jest.fn() }, User: {} }));
jest.mock('../src/middleware/auth', () => ({ isPrivileged: jest.fn(() => false) }));
const { LoginAttempt } = require('../src/models');
const { isPrivileged } = require('../src/middleware/auth');
const { listLogins, getLoginById } = require('../src/controllers/loginController');

describe('login history access and filters', () => {
  let req, res, next;
  beforeEach(() => {
    jest.clearAllMocks(); req = { query: {}, params: { id: 'login-1' }, user: { id: 'user-1' }, userRole: 'registered_user' };
    res = { json: jest.fn() }; next = jest.fn();
    LoginAttempt.findAndCountAll.mockResolvedValue({ rows: [], count: 0 });
  });
  test('scopes non-privileged login history to the current user', async () => {
    await listLogins(req, res, next);
    expect(LoginAttempt.findAndCountAll.mock.calls[0][0].where).toEqual({ userId: 'user-1' });
  });
  test('allows privileged listing and validates sort columns', async () => {
    isPrivileged.mockReturnValue(true); req.query = { sortBy: 'passwordHash', sortOrder: 'ASC', riskLevel: 'high' };
    await listLogins(req, res, next);
    const query = LoginAttempt.findAndCountAll.mock.calls[0][0];
    expect(query.where).toEqual({ riskLevel: 'high' });
    expect(query.order).toEqual([['createdAt', 'ASC']]);
  });
  test('combines allowed status, search and date filters', async () => {
    req.query = { status: 'failed', search: '  203.0.113.4 ', startDate: '2026-01-01', endDate: '2026-01-31' };
    await listLogins(req, res, next);
    const where = LoginAttempt.findAndCountAll.mock.calls[0][0].where;
    expect(where.status).toBe('failed'); expect(where[Op.or]).toHaveLength(4);
    expect(where[Op.or][1].ipAddress[Op.like]).toBe('%203.0.113.4%');
    expect(where.createdAt[Op.gte]).toEqual(new Date('2026-01-01'));
  });
  test('blocks a user from reading another user login record', async () => {
    LoginAttempt.findByPk.mockResolvedValue({ userId: 'other-user' });
    await getLoginById(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403, code: 'FORBIDDEN' }));
  });
});