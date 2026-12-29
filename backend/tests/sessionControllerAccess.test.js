jest.mock('../src/models', () => ({ UserSession: { findAndCountAll: jest.fn(), findByPk: jest.fn() }, User: {} }));
jest.mock('../src/middleware/auth', () => ({ isPrivileged: jest.fn(() => false) }));
jest.mock('../src/services/auditService', () => ({ logAudit: jest.fn() }));
const { UserSession } = require('../src/models');
const { isPrivileged } = require('../src/middleware/auth');
const { logAudit } = require('../src/services/auditService');
const { listSessions, revokeSession } = require('../src/controllers/sessionController');

describe('session controller access rules', () => {
  let req, res, next;
  beforeEach(() => { jest.clearAllMocks(); req = { query: {}, params: { id: 's-1' }, user: { id: 'u-1' }, userRole: 'registered_user', session: { id: 's-1' } }; res = { json: jest.fn() }; next = jest.fn(); });
  test('hides token identifiers and limits regular users to their own sessions', async () => {
    UserSession.findAndCountAll.mockResolvedValue({ rows: [{ id: 's-1', toJSON: () => ({ id: 's-1' }) }], count: 1 });
    await listSessions(req, res, next);
    expect(UserSession.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'u-1' }, attributes: { exclude: ['tokenJti'] } }));
    expect(res.json.mock.calls[0][0].data[0].isCurrent).toBe(true);
  });
  test('allows privileged roles to list sessions across users', async () => {
    isPrivileged.mockReturnValue(true); UserSession.findAndCountAll.mockResolvedValue({ rows: [], count: 0 });
    await listSessions(req, res, next);
    expect(UserSession.findAndCountAll.mock.calls[0][0].where).toEqual({});
  });
  test('prevents cross-user revocation and does not audit denied actions', async () => {
    UserSession.findByPk.mockResolvedValue({ id: 's-1', userId: 'u-2', update: jest.fn() });
    await revokeSession(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403, code: 'FORBIDDEN' }));
    expect(logAudit).not.toHaveBeenCalled();
  });
  test('audits successful session revocation', async () => {
    const session = { id: 's-1', userId: 'u-1', update: jest.fn() }; UserSession.findByPk.mockResolvedValue(session);
    await revokeSession(req, res, next);
    expect(session.update).toHaveBeenCalledWith(expect.objectContaining({ isActive: false, revokedAt: expect.any(Date) }));
    expect(logAudit).toHaveBeenCalledWith(expect.objectContaining({ action: 'SESSION_REVOKED', resourceId: 's-1' }));
  });
});