const { v4: uuidv4 } = require('uuid');
const { AnomalyPrediction, User } = require('../models');
const aiClient = require('../services/aiClient');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');
const { logAudit } = require('../services/auditService');

const detectAnomaly = async (req, res, next) => {
  try {
    const features = {
      login_frequency_24h: Number(req.body.login_frequency_24h ?? 3),
      failed_login_frequency_1h: Number(req.body.failed_login_frequency_1h ?? 0),
      hour_of_day: Number(req.body.hour_of_day ?? new Date().getHours()),
      is_new_device: req.body.is_new_device ? 1 : 0,
      location_change_km: Number(req.body.location_change_km ?? 0),
      is_new_location: req.body.is_new_location ? 1 : 0,
      active_sessions_count: Number(req.body.active_sessions_count ?? 1),
      minutes_since_last_login: Number(req.body.minutes_since_last_login ?? 480),
      session_duration_avg_min: Number(req.body.session_duration_avg_min ?? 45),
      user_id: req.body.userId || null,
    };

    const prediction = await aiClient.detectAnomaly(features);

    const saved = await AnomalyPrediction.create({
      id: uuidv4(),
      userId: req.body.userId || req.user.id,
      modelName: prediction.model_name || 'IsolationForest-v1',
      isAnomaly: Boolean(prediction.is_anomaly),
      anomalyScore: prediction.anomaly_score || 0,
      normalizedRiskScore: prediction.normalized_risk_score || 0,
      riskClassification: prediction.risk_classification || 'low',
      features,
      explanations: prediction.explanations || [],
      modelNote: prediction.data_disclaimer || 'Synthetic-data baseline model; advisory only.',
      isSimulated: false,
    });

    await logAudit({
      req,
      action: 'AI_ANOMALY_CHECK',
      resourceType: 'anomaly_prediction',
      resourceId: saved.id,
      details: {
        isAnomaly: saved.isAnomaly,
        riskScore: saved.normalizedRiskScore,
        model: saved.modelName,
      },
    });

    res.json({ prediction: saved, raw: prediction });
  } catch (err) {
    next(err);
  }
};

const listPredictions = async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 20);
    const { isAnomaly, riskClassification } = req.query;

    const where = {};
    if (isAnomaly === 'true') where.isAnomaly = true;
    else if (isAnomaly === 'false') where.isAnomaly = false;
    if (riskClassification && ['low', 'medium', 'high'].includes(riskClassification)) {
      where.riskClassification = riskClassification;
    }

    const { rows, count } = await AnomalyPrediction.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'fullName'] }],
    });

    res.json(formatPaginatedResponse(rows, count, page, limit));
  } catch (err) {
    next(err);
  }
};

const getModelStatus = async (_req, res, next) => {
  try {
    const status = await aiClient.getModelStatus();
    res.json(status);
  } catch (err) {
    next(err);
  }
};

module.exports = { detectAnomaly, listPredictions, getModelStatus };
