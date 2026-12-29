const { DataTypes } = require('sequelize');
const { sequelize, isSqlite } = require('../config/database');

const jsonType = isSqlite ? DataTypes.JSON : DataTypes.JSONB;

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    username: { type: DataTypes.STRING(60), allowNull: false, unique: true },
    email: {
      type: DataTypes.STRING(160),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false, field: 'password_hash' },
    fullName: { type: DataTypes.STRING(120), allowNull: false, field: 'full_name' },
    department: { type: DataTypes.STRING(100), allowNull: false, defaultValue: 'General' },
    roleId: { type: DataTypes.UUID, allowNull: false, field: 'role_id' },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'active',
      validate: { isIn: [['active', 'suspended', 'locked']] },
    },
    failedLoginAttempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'failed_login_attempts',
    },
    lockoutUntil: { type: DataTypes.DATE, allowNull: true, field: 'lockout_until' },
    lastLoginAt: { type: DataTypes.DATE, allowNull: true, field: 'last_login_at' },
    lastLoginIp: { type: DataTypes.STRING(64), allowNull: true, field: 'last_login_ip' },
    knownDevices: { type: jsonType, allowNull: false, defaultValue: [], field: 'known_devices' },
    knownLocations: { type: jsonType, allowNull: false, defaultValue: [], field: 'known_locations' },
    riskScore: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: 'risk_score',
      validate: { min: 0, max: 100 },
    },
    isSimulated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_simulated' },
  },
  {
    tableName: 'users',
    defaultScope: { attributes: { exclude: ['passwordHash'] } },
    scopes: { withPassword: { attributes: {} } },
  }
);

module.exports = User;
