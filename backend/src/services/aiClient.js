const axios = require('axios');
const env = require('../config/env');

const client = axios.create({
  baseURL: env.ai.serviceUrl,
  timeout: env.ai.timeoutMs,
  headers: { 'Content-Type': 'application/json' },
});

const getAiHealth = async () => {
  try {
    const res = await client.get('/health');
    return { reachable: true, ...res.data };
  } catch (err) {
    return {
      reachable: false,
      status: 'offline',
      model_ready: false,
      error: err.message,
    };
  }
};

const getModelStatus = async () => {
  try {
    const res = await client.get('/model/status');
    return { reachable: true, ...res.data };
  } catch (err) {
    return {
      reachable: false,
      status: 'offline',
      model_ready: false,
      training_samples: 0,
      model_name: 'IsolationForest-v1',
      data_source: 'unavailable',
      disclaimer:
        'AI microservice is currently offline. Rule-based detection continues operating normally.',
      error: err.message,
    };
  }
};

// Local explainable statistical fallback if the Python FastAPI service is unreachable
const computeLocalFallback = (features) => {
  let risk = 10;
  const explanations = [];

  if ((features.failed_login_frequency_1h || 0) >= 3) {
    risk += 32;
    explanations.push({
      feature: 'failed_login_frequency_1h',
      value: features.failed_login_frequency_1h,
      baseline_mean: 0.4,
      deviation_sigma: 3.1,
      reason: `High failed login attempts (${features.failed_login_frequency_1h} in 1h).`,
      contribution: 'high',
    });
  }
  if ((features.login_frequency_24h || 0) >= 12) {
    risk += 22;
    explanations.push({
      feature: 'login_frequency_24h',
      value: features.login_frequency_24h,
      baseline_mean: 3.2,
      deviation_sigma: 2.5,
      reason: `Elevated 24h login velocity (${features.login_frequency_24h} logins).`,
      contribution: 'medium',
    });
  }
  if ((features.is_new_device || 0) >= 1) {
    risk += 16;
    explanations.push({
      feature: 'is_new_device',
      value: 1,
      baseline_mean: 0.06,
      deviation_sigma: 1.9,
      reason: 'Unrecognized device fingerprint detected.',
      contribution: 'medium',
    });
  }
  if ((features.location_change_km || 0) >= 500 || (features.is_new_location || 0) >= 1) {
    risk += 22;
    explanations.push({
      feature: 'location_change_km',
      value: features.location_change_km || 0,
      baseline_mean: 18,
      deviation_sigma: 2.8,
      reason: 'Significant or previously unseen login location change.',
      contribution: 'high',
    });
  }
  if (features.hour_of_day < 5.5 || features.hour_of_day >= 22) {
    risk += 12;
    explanations.push({
      feature: 'hour_of_day',
      value: features.hour_of_day,
      baseline_mean: 13.5,
      deviation_sigma: 1.8,
      reason: 'Off-hours login timestamp compared to baseline work window.',
      contribution: 'low',
    });
  }

  const normalized = Math.min(100, Math.max(0, Math.round(risk)));
  const isAnomaly = normalized >= 65;
  const riskClassification = normalized >= 70 ? 'high' : normalized >= 30 ? 'medium' : 'low';

  return {
    model_name: 'IsolationForest-local-fallback',
    model_ready: false,
    is_anomaly: isAnomaly,
    anomaly_score: Number(((50 - normalized) / 250).toFixed(4)),
    normalized_risk_score: normalized,
    risk_classification: riskClassification,
    explanations,
    features_analyzed: features,
    data_disclaimer:
      'Python AI microservice unreachable; computed using deterministic fallback scoring. Start ai-service for full Isolation Forest inference.',
  };
};

const detectAnomaly = async (features) => {
  try {
    const res = await client.post('/predict', features);
    return res.data;
  } catch (_err) {
    return computeLocalFallback(features);
  }
};

module.exports = { getAiHealth, getModelStatus, detectAnomaly };
