const { Op } = require('sequelize');
const { v4: uuidv4 } = require('uuid');
const {
  LoginAttempt,
  UserSession,
  SecurityEvent,
  SecurityAlert,
  AnomalyPrediction,
  SystemSetting,
} = require('../models');
const { haversineKm, lookupIpLocation } = require('../utils/geoLookup');
const aiClient = require('./aiClient');
const { createNotification } = require('./notificationService');
const { emitToSoc } = require('./socketService');

const DEFAULT_RULES = {
  failedAttemptsWindowMinutes: 15,
  failedAttemptsThreshold: 3,
  rapidAttemptThreshold: 6,
  rapidAttemptWindowMinutes: 5,
  maxSimultaneousSessions: 3,
  unusualHourStart: 22,
  unusualHourEnd: 5,
  newDeviceWeight: 20,
  newLocationWeight: 25,
  rapidLocationChangeWeight: 30,
  unusualTimeWeight: 15,
  multipleFailuresWeight: 35,
  aiAnomalyBlendWeight: 0.4,
};

const getDetectionRules = async () => {
  const setting = await SystemSetting.findOne({ where: { settingKey: 'detection_rules' } });
  return setting && setting.settingValue ? { ...DEFAULT_RULES, ...setting.settingValue } : DEFAULT_RULES;
};

const classifyRiskLevel = (score) => {
  if (score >= 70) return 'high';
  if (score >= 30) return 'medium';
  return 'low';
};

const severityFromScore = (score) => {
  if (score >= 85) return 'critical';
  if (score >= 70) return 'high';
  if (score >= 35) return 'medium';
  return 'low';
};

const evaluateLoginRisk = async ({
  user,
  username,
  ipAddress,
  locationInfo,
  deviceInfo,
  isPasswordValid,
  now = new Date(),
  runAiCheck = true,
}) => {
  const rules = await getDetectionRules();
  const riskFactors = [];
  let riskScore = 0;

  const fifteenMinAgo = new Date(now.getTime() - rules.failedAttemptsWindowMinutes * 60 * 1000);
  const fiveMinAgo = new Date(now.getTime() - rules.rapidAttemptWindowMinutes * 60 * 1000);
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // Recent failed attempts
  const recentFailedCount = await LoginAttempt.count({
    where: {
      username,
      status: { [Op.in]: ['failed', 'locked'] },
      createdAt: { [Op.gte]: fifteenMinAgo },
    },
  });

  if (!isPasswordValid) {
    riskScore += 22;
    riskFactors.push({
      rule: 'failed_authentication',
      label: 'Invalid credentials submitted',
      weight: 22,
    });
  }

  if (recentFailedCount + (isPasswordValid ? 0 : 1) >= rules.failedAttemptsThreshold) {
    riskScore += rules.multipleFailuresWeight;
    riskFactors.push({
      rule: 'multiple_failed_attempts',
      label: `${recentFailedCount + (isPasswordValid ? 0 : 1)} failed login attempts within ${rules.failedAttemptsWindowMinutes} minutes`,
      weight: rules.multipleFailuresWeight,
    });
  }

  // Rapid repeated attempts in short window
  const rapidAttempts = await LoginAttempt.count({
    where: {
      [Op.or]: [{ username }, { ipAddress }],
      createdAt: { [Op.gte]: fiveMinAgo },
    },
  });

  if (rapidAttempts >= rules.rapidAttemptThreshold) {
    riskScore += 18;
    riskFactors.push({
      rule: 'rapid_attempts',
      label: `${rapidAttempts} login attempts in ${rules.rapidAttemptWindowMinutes} minutes`,
      weight: 18,
    });
  }

  let isNewDevice = 0;
  let isNewLocation = 0;
  let locationChangeKm = 0;
  let activeSessionsCount = 0;
  let minutesSinceLastLogin = 720;

  if (user) {
    const knownDevices = Array.isArray(user.knownDevices) ? user.knownDevices : [];
    const deviceKey = `${deviceInfo.browser}-${deviceInfo.os}-${deviceInfo.deviceType}`.toLowerCase();
    if (knownDevices.length > 0 && !knownDevices.includes(deviceKey) && !knownDevices.includes(deviceInfo.deviceFingerprint)) {
      isNewDevice = 1;
      riskScore += rules.newDeviceWeight;
      riskFactors.push({
        rule: 'new_device',
        label: `Unrecognized device (${deviceInfo.browser} on ${deviceInfo.os})`,
        weight: rules.newDeviceWeight,
      });
    }

    const knownLocations = Array.isArray(user.knownLocations) ? user.knownLocations : [];
    if (
      knownLocations.length > 0 &&
      locationInfo.location !== 'Local Network' &&
      !knownLocations.includes(locationInfo.location)
    ) {
      isNewLocation = 1;
      riskScore += rules.newLocationWeight;
      riskFactors.push({
        rule: 'unusual_location',
        label: `Unusual login location (${locationInfo.location})`,
        weight: rules.newLocationWeight,
      });
    }

    // Check rapid location change relative to most recent successful login
    const prevLogin = await LoginAttempt.findOne({
      where: { userId: user.id, status: { [Op.in]: ['success', 'suspicious'] } },
      order: [['createdAt', 'DESC']],
    });

    if (prevLogin) {
      minutesSinceLastLogin = Math.max(0.5, (now.getTime() - new Date(prevLogin.createdAt).getTime()) / 60000);
      const prevLoc = lookupIpLocation(prevLogin.ipAddress, prevLogin.location);
      locationChangeKm = haversineKm(prevLoc.lat, prevLoc.lon, locationInfo.lat, locationInfo.lon);

      if (locationChangeKm >= 400 && minutesSinceLastLogin <= 180) {
        riskScore += rules.rapidLocationChangeWeight;
        riskFactors.push({
          rule: 'rapid_location_change',
          label: `Rapid location shift (~${locationChangeKm} km in ${Math.round(minutesSinceLastLogin)} min)`,
          weight: rules.rapidLocationChangeWeight,
        });
      }
    }

    // Multiple simultaneous active sessions
    activeSessionsCount = await UserSession.count({
      where: { userId: user.id, isActive: true },
    });

    if (activeSessionsCount >= rules.maxSimultaneousSessions) {
      riskScore += 18;
      riskFactors.push({
        rule: 'multiple_sessions',
        label: `${activeSessionsCount} concurrent active sessions`,
        weight: 18,
      });
    }
  }

  // Unusual login hour
  const hour = now.getHours() + now.getMinutes() / 60;
  if (hour >= rules.unusualHourStart || hour < rules.unusualHourEnd) {
    riskScore += rules.unusualTimeWeight;
    riskFactors.push({
      rule: 'unusual_time',
      label: `Off-hours login attempt (${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')})`,
      weight: rules.unusualTimeWeight,
    });
  }

  // Query AI microservice for behavioral anomaly score
  let aiResult = null;
  if (runAiCheck) {
    const logins24h = await LoginAttempt.count({
      where: { username, createdAt: { [Op.gte]: oneDayAgo } },
    });
    const failed1h = await LoginAttempt.count({
      where: {
        username,
        status: { [Op.in]: ['failed', 'locked'] },
        createdAt: { [Op.gte]: oneHourAgo },
      },
    });

    aiResult = await aiClient.detectAnomaly({
      login_frequency_24h: logins24h + 1,
      failed_login_frequency_1h: failed1h + (isPasswordValid ? 0 : 1),
      hour_of_day: Number(hour.toFixed(2)),
      is_new_device: isNewDevice,
      location_change_km: locationChangeKm,
      is_new_location: isNewLocation,
      active_sessions_count: activeSessionsCount + (isPasswordValid ? 1 : 0),
      minutes_since_last_login: Number(minutesSinceLastLogin.toFixed(1)),
      session_duration_avg_min: 45,
      user_id: user ? user.id : null,
    });

    if (aiResult && aiResult.is_anomaly) {
      const blend = Math.round(aiResult.normalized_risk_score * 0.25);
      riskScore = Math.max(riskScore, Math.round(riskScore * (1 - rules.aiAnomalyBlendWeight) + aiResult.normalized_risk_score * rules.aiAnomalyBlendWeight));
      riskFactors.push({
        rule: 'ai_anomaly',
        label: `AI anomaly model flagged unusual behavior (score ${aiResult.normalized_risk_score}/100)`,
        weight: blend,
      });
    }
  }

  riskScore = Math.min(100, Math.max(0, Math.round(riskScore)));
  const riskLevel = classifyRiskLevel(riskScore);

  return {
    riskScore,
    riskLevel,
    riskFactors,
    aiResult,
    isNewDevice: Boolean(isNewDevice),
    isNewLocation: Boolean(isNewLocation),
    locationChangeKm,
  };
};

const recordSecurityOutcome = async ({ user, loginAttempt, evaluation }) => {
  const { riskScore, riskFactors, aiResult } = evaluation;

  // Persist AI prediction if available
  if (aiResult) {
    await AnomalyPrediction.create({
      id: uuidv4(),
      userId: user ? user.id : null,
      loginAttemptId: loginAttempt.id,
      modelName: aiResult.model_name || 'IsolationForest-v1',
      isAnomaly: Boolean(aiResult.is_anomaly),
      anomalyScore: aiResult.anomaly_score || 0,
      normalizedRiskScore: aiResult.normalized_risk_score || riskScore,
      riskClassification: aiResult.risk_classification || classifyRiskLevel(riskScore),
      features: aiResult.features_analyzed || {},
      explanations: aiResult.explanations || [],
      modelNote: aiResult.data_disclaimer || 'Synthetic-data baseline model; advisory only.',
      isSimulated: false,
    });
  }

  if (riskScore < 30 && !(aiResult && aiResult.is_anomaly)) {
    return { securityEvent: null, securityAlert: null };
  }

  const primaryRule = riskFactors[0] ? riskFactors[0].rule : 'suspicious_login';
  const categoryMap = {
    multiple_failed_attempts: 'Multiple failed login attempts',
    new_device: 'New device login',
    unusual_location: 'Unusual login location',
    rapid_location_change: 'Suspicious authentication behaviour',
    ai_anomaly: 'Anomalous activity',
    failed_authentication: 'Suspicious authentication behaviour',
  };
  const category = riskScore >= 70 ? 'High-risk login' : categoryMap[primaryRule] || 'Suspicious authentication behaviour';
  const severity = severityFromScore(riskScore);

  const event = await SecurityEvent.create({
    id: uuidv4(),
    userId: user ? user.id : null,
    loginAttemptId: loginAttempt.id,
    eventType: primaryRule,
    category,
    severity,
    riskScore,
    title: `${category} detected for ${loginAttempt.username}`,
    description: riskFactors.map((f) => f.label).join('; ') || 'Elevated login risk score detected.',
    ipAddress: loginAttempt.ipAddress,
    location: loginAttempt.location,
    metadata: {
      browser: loginAttempt.browser,
      os: loginAttempt.os,
      deviceType: loginAttempt.deviceType,
      status: loginAttempt.status,
      riskFactors,
    },
    isSimulated: false,
  });

  emitToSoc('security_event:new', event.toJSON());

  let alert = null;
  if (riskScore >= 50 || (aiResult && aiResult.is_anomaly)) {
    const alertCode = `CS-ALT-${String(Date.now()).slice(-6)}${Math.floor(Math.random() * 9)}`;
    alert = await SecurityAlert.create({
      id: uuidv4(),
      alertCode,
      userId: user ? user.id : null,
      securityEventId: event.id,
      title: `${category} (${loginAttempt.username})`,
      description: event.description,
      category,
      severity,
      riskScore,
      status: 'New',
      source: aiResult && aiResult.is_anomaly ? 'ai_isolation_forest' : 'rule_engine',
      detectedAt: new Date(),
      isSimulated: false,
    });

    emitToSoc('alert:new', alert.toJSON());

    await createNotification({
      targetRole: 'security_analyst',
      title: `${severity.toUpperCase()} Alert: ${alertCode}`,
      message: `${category} detected for ${loginAttempt.username} (Risk ${riskScore}/100).`,
      type: 'alert',
      severity,
      relatedAlertId: alert.id,
    });

    if (user && riskScore >= 60) {
      await createNotification({
        userId: user.id,
        title: 'Suspicious Sign-In Detected on Your Account',
        message: `A ${severity}-risk login attempt was detected from ${loginAttempt.location} (${loginAttempt.browser} on ${loginAttempt.os}).`,
        type: 'security',
        severity,
        relatedAlertId: alert.id,
      });
    }
  }

  return { securityEvent: event, securityAlert: alert };
};

module.exports = { evaluateLoginRisk, recordSecurityOutcome, getDetectionRules, classifyRiskLevel };
