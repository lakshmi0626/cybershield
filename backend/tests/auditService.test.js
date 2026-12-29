jest.mock('../src/models', () => ({ AuditLog: { create: jest.fn() } }));
const { AuditLog } = require('../src/models');
const { logAudit } = require('../src/services/auditService');

describe('audit service', () => {
  beforeEach(() => { jest.clearAllMocks(); AuditLog.create.mockResolvedValue({}); });
  test('derives actor and request metadata from authenticated request', async () => {
    await logAudit({
      req: { user: { id: 'u-1', username: 'analyst' }, userRole: 'security_analyst',
        headers: { 'x-forwarded-for': '203.0.113.4, 10.0.0.1', 'user-agent': 'TestAgent' }, ip: '127.0.0.1' },
      action: 'LOGIN_FAILED', resourceType: 'login_attempt', resourceId: 42,
    });
    expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      actorId: 'u-1', actorUsername: 'analyst', actorRole: 'security_analyst',
      action: 'LOGIN_FAILED', resourceType: 'login_attempt', resourceId: '42',
      ipAddress: '203.0.113.4', userAgent: 'TestAgent',
    }));
  });
  test('uses system identity when no request context is supplied', async () => {
    await logAudit({ action: 'SYSTEM_CHECK', resourceType: 'service' });
    expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      actorUsername: 'system', actorRole: 'system', actorId: null, ipAddress: null,
    }));
  });
  test('does not throw when audit persistence fails', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    AuditLog.create.mockRejectedValueOnce(new Error('database unavailable'));
    await expect(logAudit({ action: 'TEST', resourceType: 'test' })).resolves.toBeUndefined();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});