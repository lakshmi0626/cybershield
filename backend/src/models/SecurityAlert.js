const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const SecurityAlert = sequelize.define(
  'SecurityAlert',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    alertCode: { type: DataTypes.STRING(40), allowNull: false, unique: true, field: 'alert_code' },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    securityEventId: { type: DataTypes.UUID, allowNull: true, field: 'security_event_id' },
    assignedTo: { type: DataTypes.UUID, allowNull: true, field: 'assigned_to' },
    title: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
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
    status: {
      type: DataTypes.STRING(24),
      allowNull: false,
      defaultValue: 'New',
      validate: { isIn: [['New', 'Investigating', 'Resolved', 'False Positive']] },
    },
    source: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'rule_engine' },
    resolutionSummary: { type: DataTypes.TEXT, allowNull: true, field: 'resolution_summary' },
    isSimulated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_simulated' },
    detectedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: 'detected_at',
    },
    resolvedAt: { type: DataTypes.DATE, allowNull: true, field: 'resolved_at' },
  },
  { tableName: 'security_alerts' }
);

module.exports = SecurityAlert;
