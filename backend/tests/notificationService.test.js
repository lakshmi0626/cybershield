jest.mock('../src/models', () => ({ Notification: { create: jest.fn() } }));
jest.mock('../src/services/socketService', () => ({
  emitToSoc: jest.fn(), emitToUser: jest.fn(), emitToRole: jest.fn(),
}));
const { Notification } = require('../src/models');
const { emitToSoc, emitToUser, emitToRole } = require('../src/services/socketService');
const { createNotification } = require('../src/services/notificationService');

describe('Notification delivery service', () => {
  beforeEach(() => jest.clearAllMocks());

  test('persists a user notification and emits it to that user room', async () => {
    const record = { id: 'n-1', toJSON: () => ({ id: 'n-1', title: 'Sign-in alert' }) };
    Notification.create.mockResolvedValue(record);
    await expect(createNotification({ userId: 'u-1', title: 'Sign-in alert', message: 'New login' })).resolves.toBe(record);
    expect(Notification.create).toHaveBeenCalledWith(expect.objectContaining({
      userId: 'u-1', targetRole: null, type: 'info', severity: 'low', isRead: false,
    }));
    expect(emitToUser).toHaveBeenCalledWith('u-1', 'notification:new', { id: 'n-1', title: 'Sign-in alert' });
    expect(emitToSoc).not.toHaveBeenCalled();
  });

  test('routes analyst and admin notifications to SOC monitoring', async () => {
    Notification.create.mockResolvedValue({ toJSON: () => ({ id: 'n-2' }) });
    await createNotification({ targetRole: 'security_analyst', title: 'Alert', message: 'Review alert' });
    expect(emitToSoc).toHaveBeenCalledWith('notification:new', { id: 'n-2' });
    expect(emitToRole).not.toHaveBeenCalled();
  });

  test('routes other role notifications to the matching role room', async () => {
    Notification.create.mockResolvedValue({ toJSON: () => ({ id: 'n-3' }) });
    await createNotification({ targetRole: 'registered_user', title: 'Notice', message: 'Account update' });
    expect(emitToRole).toHaveBeenCalledWith('registered_user', 'notification:new', { id: 'n-3' });
  });
});
