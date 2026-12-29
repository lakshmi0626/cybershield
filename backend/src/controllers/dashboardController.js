const { Op } = require('sequelize');
const {
  User,
  LoginAttempt,
  SecurityEvent,
  SecurityAlert,
  UserSession,
  AnomalyPrediction,
} = require('../models');
const aiClient = require('../services/aiClient');

const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

const getOverview = async (req, res, next) => {
  try {
    const [
      totalUsers,
      successfulLogins,
      failedLogins,
      suspiciousActivities,
      activeSessions,
      openAlerts,
      criticalAlerts,
      totalAnomalies,
      recentLogins,
      latestAlerts,
      highRiskUsers,
      recentEvents,
      aiHealth,
    ] = await Promise.all([
      User.count(),
      LoginAttempt.count({ where: { status: 'success' } }),
      LoginAttempt.count({ where: { status: { [Op.in]: ['failed', 'locked'] } } }),
      LoginAttempt.count({ where: { status: 'suspicious' } }),
      UserSession.count({ where: { isActive: true } }),
      SecurityAlert.count({ where: { status: { [Op.in]: ['New', 'Investigating'] } } }),
      SecurityAlert.count({
        where: { severity: 'critical', status: { [Op.in]: ['New', 'Investigating'] } },
      }),
      AnomalyPrediction.count({ where: { isAnomaly: true } }),
      LoginAttempt.findAll({
        order: [['createdAt', 'DESC']],
        limit: 8,
        attributes: ['id', 'username', 'ipAddress', 'browser', 'os', 'deviceType', 'location', 'status', 'riskScore', 'riskLevel', 'isSimulated', 'createdAt'],
      }),
      SecurityAlert.findAll({
        order: [['detectedAt', 'DESC']],
        limit: 6,
        include: [{ model: User, as: 'user', attributes: ['id', 'username', 'fullName'] }],
      }),
      User.findAll({
        order: [['riskScore', 'DESC']],
        limit: 6,
        attributes: ['id', 'username', 'fullName', 'department', 'riskScore', 'status', 'lastLoginAt', 'isSimulated'],
      }),
      SecurityEvent.findAll({
        order: [['createdAt', 'DESC']],
        limit: 8,
      }),
      aiClient.getAiHealth(),
    ]);

    res.json({
      kpis: {
        totalUsers,
        successfulLogins,
        failedLogins,
        suspiciousActivities,
        activeSessions,
        openAlerts,
        criticalAlerts,
        totalAnomalies,
      },
      recentLogins,
      latestAlerts,
      highRiskUsers,
      recentEvents,
      systemHealth: {
        api: { status: 'healthy', uptimeSec: Math.round(process.uptime()) },
        database: { status: 'healthy' },
        realtime: { status: 'healthy' },
        aiService: {
          status: aiHealth.reachable ? 'healthy' : 'degraded_fallback',
          modelReady: Boolean(aiHealth.model_ready),
          trainingSamples: aiHealth.training_samples || 0,
        },
      },
      dataNotice: 'Includes simulated demo telemetry labeled with isSimulated=true.',
    });
  } catch (err) {
    next(err);
  }
};

const getLoginTrends = async (req, res, next) => {
  try {
    const days = Math.min(60, Math.max(7, parseInt(req.query.days, 10) || 14));
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [attempts, events, predictions] = await Promise.all([
      LoginAttempt.findAll({
        where: { createdAt: { [Op.gte]: since } },
        attributes: ['status', 'riskScore', 'createdAt'],
      }),
      SecurityEvent.findAll({
        where: { createdAt: { [Op.gte]: since } },
        attributes: ['severity', 'createdAt'],
      }),
      AnomalyPrediction.findAll({
        where: { createdAt: { [Op.gte]: since } },
        attributes: ['isAnomaly', 'normalizedRiskScore', 'createdAt'],
      }),
    ]);

    const buckets = {};
    for (let i = days - 1; i >= 0; i -= 1) {
      const key = dayKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
      buckets[key] = {
        date: key,
        label: key.slice(5),
        total: 0,
        success: 0,
        failed: 0,
        suspicious: 0,
        incidents: 0,
        anomalies: 0,
        avgRisk: 0,
        _riskSum: 0,
      };
    }

    attempts.forEach((a) => {
      const key = dayKey(a.createdAt);
      if (!buckets[key]) return;
      buckets[key].total += 1;
      buckets[key]._riskSum += a.riskScore || 0;
      if (a.status === 'success') buckets[key].success += 1;
      else if (a.status === 'suspicious') buckets[key].suspicious += 1;
      else buckets[key].failed += 1;
    });

    events.forEach((e) => {
      const key = dayKey(e.createdAt);
      if (buckets[key]) buckets[key].incidents += 1;
    });

    predictions.forEach((p) => {
      const key = dayKey(p.createdAt);
      if (buckets[key] && p.isAnomaly) buckets[key].anomalies += 1;
    });

    const series = Object.values(buckets).map((b) => ({
      date: b.date,
      label: b.label,
      total: b.total,
      success: b.success,
      failed: b.failed,
      suspicious: b.suspicious,
      incidents: b.incidents,
      anomalies: b.anomalies,
      avgRisk: b.total ? Math.round(b._riskSum / b.total) : 0,
    }));

    res.json({ days, series });
  } catch (err) {
    next(err);
  }
};

const getThreatDistribution = async (_req, res, next) => {
  try {
    const [alerts, events] = await Promise.all([
      SecurityAlert.findAll({ attributes: ['severity', 'category', 'status'] }),
      SecurityEvent.findAll({ attributes: ['severity', 'category'] }),
    ]);

    const sevCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    const statusCounts = { New: 0, Investigating: 0, Resolved: 0, 'False Positive': 0 };
    const categoryCounts = {};

    alerts.forEach((a) => {
      if (sevCounts[a.severity] !== undefined) sevCounts[a.severity] += 1;
      if (statusCounts[a.status] !== undefined) statusCounts[a.status] += 1;
      categoryCounts[a.category] = (categoryCounts[a.category] || 0) + 1;
    });

    const eventSevCounts = { critical: 0, high: 0, medium: 0, low: 0 };
    events.forEach((e) => {
      if (eventSevCounts[e.severity] !== undefined) eventSevCounts[e.severity] += 1;
    });

    res.json({
      bySeverity: Object.entries(sevCounts).map(([name, value]) => ({ name, value })),
      byStatus: Object.entries(statusCounts).map(([name, value]) => ({ name, value })),
      byCategory: Object.entries(categoryCounts).map(([name, value]) => ({ name, value })),
      eventsBySeverity: Object.entries(eventSevCounts).map(([name, value]) => ({ name, value })),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getOverview, getLoginTrends, getThreatDistribution };
