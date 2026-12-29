const { DataTypes } = require('sequelize');
const { sequelize, isSqlite } = require('../config/database');

const jsonType = isSqlite ? DataTypes.JSON : DataTypes.JSONB;

const SystemSetting = sequelize.define(
  'SystemSetting',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    settingKey: { type: DataTypes.STRING(80), allowNull: false, unique: true, field: 'setting_key' },
    settingValue: { type: jsonType, allowNull: false, field: 'setting_value' },
    description: { type: DataTypes.STRING(255), allowNull: true },
    updatedBy: { type: DataTypes.UUID, allowNull: true, field: 'updated_by' },
  },
  { tableName: 'system_settings' }
);

module.exports = SystemSetting;
