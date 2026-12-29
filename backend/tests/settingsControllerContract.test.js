jest.mock('../src/models', () => ({ SystemSetting: { findAll: jest.fn(), findOrCreate: jest.fn() } }));
jest.mock('../src/services/auditService', () => ({ logAudit: jest.fn() }));
const { SystemSetting } = require('../src/models');
const { logAudit } = require('../src/services/auditService');
const { listSettings, updateSetting } = require('../src/controllers/settingsController');

describe('settings controller contract', () => {
  beforeEach(() => jest.clearAllMocks());
  test('lists settings in key order', async () => {
    const rows = [{ settingKey: 'auth_lockout' }];
    SystemSetting.findAll.mockResolvedValue(rows);
    const res = { json: jest.fn() };
    await listSettings({}, res, jest.fn());
    expect(SystemSetting.findAll).toHaveBeenCalledWith({ order: [['settingKey', 'ASC']] });
    expect(res.json).toHaveBeenCalledWith(rows);
  });
  test('creates a setting and records an audit event', async () => {
    const setting = { settingKey: 'maintenance', settingValue: true };
    SystemSetting.findOrCreate.mockResolvedValue([setting, true]);
    const req = { params: { key: 'maintenance' }, body: { value: true }, user: { id: 'u1' } };
    const res = { json: jest.fn() };
    await updateSetting(req, res, jest.fn());
    expect(SystemSetting.findOrCreate).toHaveBeenCalledWith(expect.objectContaining({
      where: { settingKey: 'maintenance' },
      defaults: expect.objectContaining({ settingValue: true, updatedBy: 'u1' }),
    }));
    expect(logAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: 'SYSTEM_SETTING_UPDATED', resourceId: 'maintenance',
    }));
    expect(res.json).toHaveBeenCalledWith(setting);
  });
  test('updates existing setting while preserving omitted description', async () => {
    const setting = { description: 'Keep this', update: jest.fn().mockResolvedValue(undefined) };
    SystemSetting.findOrCreate.mockResolvedValue([setting, false]);
    await updateSetting({ params: { key: 'x' }, body: { value: 2 }, user: { id: 'u2' } }, { json: jest.fn() }, jest.fn());
    expect(setting.update).toHaveBeenCalledWith({ settingValue: 2, description: 'Keep this', updatedBy: 'u2' });
  });
  test('forwards database failures to Express', async () => {
    const error = new Error('database unavailable');
    SystemSetting.findAll.mockRejectedValue(error);
    const next = jest.fn();
    await listSettings({}, { json: jest.fn() }, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
