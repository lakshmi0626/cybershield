const { DataTypes } = require('sequelize');
const { sequelize, isSqlite } = require('../config/database');

const jsonType = isSqlite ? DataTypes.JSON : DataTypes.JSONB;

const Role = sequelize.define(
  'Role',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    description: { type: DataTypes.STRING(255), allowNull: false },
    permissions: { type: jsonType, allowNull: false, defaultValue: [] },
  },
  { tableName: 'roles' }
);

module.exports = Role;
