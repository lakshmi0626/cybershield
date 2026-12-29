const { DataTypes } = require('sequelize');
const { sequelize, isSqlite } = require('../config/database');

const jsonType = isSqlite ? DataTypes.JSON : DataTypes.JSONB;

const LoginAttempt = sequelize.define(
  'LoginAttempt',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    username: { type: DataTypes.STRING(160), allowNull: false },
    ipAddress: { type: DataTypes.STRING(64), allowNull: false, field: 'ip_address' },
    userAgent: { type: DataTypes.STRING(512), allowNull: true, field: 'user_agent' },
    browser: { type: DataTypes.STRING(100), allowNull: true },
    os: { type: DataTypes.STRING(100), allowNull: true },
    deviceType: { type: DataTypes.STRING(40), allowNull: true, field: 'device_type' },
    deviceFingerprint: { type: DataTypes.STRING(128), allowNull: true, field: 'device_fingerprint' },
    location: { type: DataTypes.STRING(160), allowNull: true },
    countryCode: { type: DataTypes.STRING(8), allowNull: true, field: 'country_code' },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: { isIn: [['success', 'failed', 'locked', 'suspicious']] },
    },
    failureReason: { type: DataTypes.STRING(255), allowNull: true, field: 'failure_reason' },
    riskScore: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'risk_score',
      validate: { min: 0, max: 100 },
    },
    riskLevel: {
      type: DataTypes.STRING(16),
      allowNull: false,
      defaultValue: 'low',
      field: 'risk_level',
      validate: { isIn: [['low', 'medium', 'high']] },
    },
    riskFactors: { type: jsonType, allowNull: false, defaultValue: [], field: 'risk_factors' },
    sessionId: { type: DataTypes.UUID, allowNull: true, field: 'session_id' },
    isSimulated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_simulated' },
  },
  { tableName: 'login_attempts' }
);

module.exports = LoginAttempt;
