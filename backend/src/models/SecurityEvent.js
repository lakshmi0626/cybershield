const { DataTypes } = require('sequelize');
const { sequelize, isSqlite } = require('../config/database');

const jsonType = isSqlite ? DataTypes.JSON : DataTypes.JSONB;

const SecurityEvent = sequelize.define(
  'SecurityEvent',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    loginAttemptId: { type: DataTypes.UUID, allowNull: true, field: 'login_attempt_id' },
    eventType: { type: DataTypes.STRING(80), allowNull: false, field: 'event_type' },
    category: { type: DataTypes.STRING(80), allowNull: false },
    severity: {
      type: DataTypes.STRING(16),
      allowNull: false,
      validate: { isIn: [['low', 'medium', 'high', 'critical']] },
    },
    riskScore: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'risk_score',
      validate: { min: 0, max: 100 },
    },
    title: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true, field: 'ip_address' },
    location: { type: DataTypes.STRING(160), allowNull: true },
    metadata: { type: jsonType, allowNull: false, defaultValue: {} },
    isSimulated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_simulated' },
  },
  { tableName: 'security_events' }
);

module.exports = SecurityEvent;
