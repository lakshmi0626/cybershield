jest.mock('../src/models', () => ({ AuditLog: { create: jest.fn() } }));

const { AuditLog } = require('../src/models');
const { logAudit } = require('../src/services/auditService');

describe('audit service resilience regression', () => {
  beforeEach(() => jest.clearAllMocks());

  test('resolves actor metadata and first forwarded IP from the request', async () => {
    AuditLog.create.mockResolvedValue({});
    const req = {
      user: { id: 'user-1', username: 'analyst' },
      userRole: 'security_analyst',
      headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.2', 'user-agent': 'TestAgent' },
      ip: '127.0.0.1',
    };
    await logAudit({ req, action: 'LOGIN_REVIEWED', resourceType: 'login' });
    expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      actorId: 'user-1', actorUsername: 'analyst', actorRole: 'security_analyst',
      ipAddress: '203.0.113.10', userAgent: 'TestAgent', status: 'success', details: {},
    }));
  });

  test('uses system defaults when no request or actor is supplied', async () => {
    AuditLog.create.mockResolvedValue({});
    await logAudit({ action: 'HEALTH_CHECK', resourceType: 'system' });
    expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      actorId: null, actorUsername: 'system', actorRole: 'system', ipAddress: null,
      userAgent: null, resourceId: null,
    }));
  });

  test('truncates long user-agent strings to 500 characters', async () => {
    AuditLog.create.mockResolvedValue({});
    await logAudit({ req: { headers: { 'user-agent': 'x'.repeat(650) }, ip: '127.0.0.1' }, action: 'A', resourceType: 'B' });
    expect(AuditLog.create.mock.calls[0][0].userAgent).toHaveLength(500);
  });

  test('does not reject the caller when audit storage fails', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    AuditLog.create.mockRejectedValue(new Error('database unavailable'));
    await expect(logAudit({ action: 'A', resourceType: 'B' })).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalledWith('[AuditLog] Failed to record audit entry:', 'database unavailable');
    errorSpy.mockRestore();
  });
});
