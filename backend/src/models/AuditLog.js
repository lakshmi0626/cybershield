const { DataTypes } = require('sequelize');
const { sequelize, isSqlite } = require('../config/database');

const jsonType = isSqlite ? DataTypes.JSON : DataTypes.JSONB;

const AuditLog = sequelize.define(
  'AuditLog',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    actorId: { type: DataTypes.UUID, allowNull: true, field: 'actor_id' },
    actorUsername: { type: DataTypes.STRING(120), allowNull: true, field: 'actor_username' },
    actorRole: { type: DataTypes.STRING(50), allowNull: true, field: 'actor_role' },
    action: { type: DataTypes.STRING(100), allowNull: false },
    resourceType: { type: DataTypes.STRING(80), allowNull: false, field: 'resource_type' },
    resourceId: { type: DataTypes.STRING(120), allowNull: true, field: 'resource_id' },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true, field: 'ip_address' },
    userAgent: { type: DataTypes.STRING(512), allowNull: true, field: 'user_agent' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'success' },
    details: { type: jsonType, allowNull: false, defaultValue: {} },
  },
  { tableName: 'audit_logs' }
);

module.exports = AuditLog;
