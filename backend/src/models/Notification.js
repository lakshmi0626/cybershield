const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Notification = sequelize.define(
  'Notification',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    targetRole: { type: DataTypes.STRING(50), allowNull: true, field: 'target_role' },
    title: { type: DataTypes.STRING(200), allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    type: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'info' },
    severity: { type: DataTypes.STRING(16), allowNull: false, defaultValue: 'low' },
    relatedAlertId: { type: DataTypes.UUID, allowNull: true, field: 'related_alert_id' },
    isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_read' },
  },
  { tableName: 'notifications' }
);

module.exports = Notification;
