const { v4: uuidv4 } = require('uuid');
const { SystemSetting } = require('../models');
const { logAudit } = require('../services/auditService');

const listSettings = async (_req, res, next) => {
  try {
    const settings = await SystemSetting.findAll({ order: [['settingKey', 'ASC']] });
    res.json(settings);
  } catch (err) {
    next(err);
  }
};

const updateSetting = async (req, res, next) => {
  try {
    const { key } = req.params;
    const { value, description } = req.body;

    const [setting, created] = await SystemSetting.findOrCreate({
      where: { settingKey: key },
      defaults: {
        id: uuidv4(),
        settingKey: key,
        settingValue: value,
        description: description || null,
        updatedBy: req.user.id,
      },
    });

    if (!created) {
      await setting.update({
        settingValue: value,
        description: description !== undefined ? description : setting.description,
        updatedBy: req.user.id,
      });
    }

    await logAudit({
      req,
      action: 'SYSTEM_SETTING_UPDATED',
      resourceType: 'system_setting',
      resourceId: key,
      details: { key, value },
    });

    res.json(setting);
  } catch (err) {
    next(err);
  }
};

module.exports = { listSettings, updateSetting };
