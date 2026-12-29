const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserSession = sequelize.define(
  'UserSession',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    tokenJti: { type: DataTypes.STRING(128), allowNull: false, unique: true, field: 'token_jti' },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true, field: 'ip_address' },
    userAgent: { type: DataTypes.STRING(512), allowNull: true, field: 'user_agent' },
    browser: { type: DataTypes.STRING(100), allowNull: true },
    os: { type: DataTypes.STRING(100), allowNull: true },
    deviceType: { type: DataTypes.STRING(40), allowNull: true, field: 'device_type' },
    deviceFingerprint: { type: DataTypes.STRING(128), allowNull: true, field: 'device_fingerprint' },
    location: { type: DataTypes.STRING(160), allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
    lastActivityAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: 'last_activity_at',
    },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' },
  },
  { tableName: 'user_sessions' }
);

module.exports = UserSession;
