const { DataTypes } = require('sequelize');
const { sequelize, isSqlite } = require('../config/database');

const jsonType = isSqlite ? DataTypes.JSON : DataTypes.JSONB;

const AnomalyPrediction = sequelize.define(
  'AnomalyPrediction',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
    loginAttemptId: { type: DataTypes.UUID, allowNull: true, field: 'login_attempt_id' },
    modelName: {
      type: DataTypes.STRING(80),
      allowNull: false,
      defaultValue: 'IsolationForest-v1',
      field: 'model_name',
    },
    isAnomaly: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_anomaly' },
    anomalyScore: { type: DataTypes.DOUBLE, allowNull: false, field: 'anomaly_score' },
    normalizedRiskScore: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'normalized_risk_score',
      validate: { min: 0, max: 100 },
    },
    riskClassification: {
      type: DataTypes.STRING(16),
      allowNull: false,
      field: 'risk_classification',
      validate: { isIn: [['low', 'medium', 'high']] },
    },
    features: { type: jsonType, allowNull: false, defaultValue: {} },
    explanations: { type: jsonType, allowNull: false, defaultValue: [] },
    modelNote: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: 'Synthetic-data baseline model; advisory only.',
      field: 'model_note',
    },
    isSimulated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'is_simulated' },
  },
  { tableName: 'anomaly_predictions' }
);

module.exports = AnomalyPrediction;
