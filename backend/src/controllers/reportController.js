const { Op } = require('sequelize');
const { LoginAttempt, SecurityAlert, AnomalyPrediction, User } = require('../models');
const { toCsv, buildPdfBuffer } = require('../services/reportService');
const { AppError } = require('../utils/errors');
const { logAudit } = require('../services/auditService');

const exportReport = async (req, res, next) => {
  try {
    const { type } = req.params;
    const format = String(req.query.format || 'csv').toLowerCase();

    let title = '';
    let rows = [];
    let columns = [];
    let summaryItems = [];

    if (type === 'login-activity' || type === 'failed-logins') {
      const onlyFailed = type === 'failed-logins';
      title = onlyFailed ? 'Failed Login Attempts Report' : 'Login Activity Report';
      rows = await LoginAttempt.findAll({
        where: onlyFailed ? { status: { [Op.in]: ['failed', 'locked'] } } : {},
        order: [['createdAt', 'DESC']],
        limit: 500,
      });
      columns = [
        { label: 'Timestamp', value: (r) => new Date(r.createdAt).toISOString() },
        { label: 'Username', key: 'username' },
        { label: 'IP Address', key: 'ipAddress' },
        { label: 'Browser', key: 'browser' },
        { label: 'OS', key: 'os' },
        { label: 'Location', key: 'location' },
        { label: 'Status', key: 'status' },
        { label: 'Risk Score', key: 'riskScore' },
        { label: 'Simulated', key: 'isSimulated' },
      ];
      summaryItems = [
        { label: 'Total Records', value: rows.length },
        { label: 'High Risk (>=70)', value: rows.filter((r) => r.riskScore >= 70).length },
        { label: 'Failed/Locked', value: rows.filter((r) => ['failed', 'locked'].includes(r.status)).length },
      ];
    } else if (type === 'security-incidents') {
      title = 'Security Incidents & Alerts Report';
      rows = await SecurityAlert.findAll({
        order: [['detectedAt', 'DESC']],
        limit: 500,
      });
      columns = [
        { label: 'Alert Code', key: 'alertCode' },
        { label: 'Detected At', value: (r) => new Date(r.detectedAt).toISOString() },
        { label: 'Title', key: 'title' },
        { label: 'Category', key: 'category' },
        { label: 'Severity', key: 'severity' },
        { label: 'Risk Score', key: 'riskScore' },
        { label: 'Status', key: 'status' },
        { label: 'Source', key: 'source' },
      ];
      summaryItems = [
        { label: 'Total Alerts', value: rows.length },
        { label: 'Open Alerts', value: rows.filter((r) => ['New', 'Investigating'].includes(r.status)).length },
        { label: 'Critical/High', value: rows.filter((r) => ['critical', 'high'].includes(r.severity)).length },
      ];
    } else if (type === 'anomaly-detection') {
      title = 'AI Anomaly Detection Report';
      rows = await AnomalyPrediction.findAll({
        order: [['createdAt', 'DESC']],
        limit: 500,
      });
      columns = [
        { label: 'Timestamp', value: (r) => new Date(r.createdAt).toISOString() },
        { label: 'Model', key: 'modelName' },
        { label: 'Anomaly', key: 'isAnomaly' },
        { label: 'Raw Score', key: 'anomalyScore' },
        { label: 'Risk Score', key: 'normalizedRiskScore' },
        { label: 'Classification', key: 'riskClassification' },
        { label: 'Note', key: 'modelNote' },
      ];
      summaryItems = [
        { label: 'Total Predictions', value: rows.length },
        { label: 'Anomalies Flagged', value: rows.filter((r) => r.isAnomaly).length },
        { label: 'High Risk', value: rows.filter((r) => r.riskClassification === 'high').length },
      ];
    } else if (type === 'monthly-summary') {
      title = 'Monthly Security Summary';
      const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const [users, logins, alerts, anomalies] = await Promise.all([
        User.count(),
        LoginAttempt.count({ where: { createdAt: { [Op.gte]: since } } }),
        SecurityAlert.count({ where: { detectedAt: { [Op.gte]: since } } }),
        AnomalyPrediction.count({ where: { isAnomaly: true, createdAt: { [Op.gte]: since } } }),
      ]);
      const failed = await LoginAttempt.count({
        where: { status: { [Op.in]: ['failed', 'locked'] }, createdAt: { [Op.gte]: since } },
      });
      rows = [
        { metric: 'Total Registered Users', value: users, notes: 'Active + locked + suspended accounts' },
        { metric: 'Logins (Last 30 Days)', value: logins, notes: 'All tracked authentication attempts' },
        { metric: 'Failed / Locked Logins (30d)', value: failed, notes: 'Potential brute-force or mistyped credentials' },
        { metric: 'Security Alerts (30d)', value: alerts, notes: 'Rule-based and AI-triggered alerts' },
        { metric: 'AI Anomalies Flagged (30d)', value: anomalies, notes: 'Advisory Isolation Forest indicators (synthetic baseline)' },
      ];
      columns = [
        { label: 'Security Metric', key: 'metric' },
        { label: 'Value', key: 'value' },
        { label: 'Notes', key: 'notes' },
      ];
      summaryItems = [
        { label: 'Users', value: users },
        { label: '30d Logins', value: logins },
        { label: '30d Alerts', value: alerts },
        { label: '30d Anomalies', value: anomalies },
      ];
    } else {
      return next(new AppError('Unknown report type requested.', 400, 'INVALID_REPORT_TYPE'));
    }

    await logAudit({
      req,
      action: 'REPORT_EXPORTED',
      resourceType: 'report',
      resourceId: type,
      details: { format, rowCount: rows.length },
    });

    const filename = `cybershield-${type}-${new Date().toISOString().slice(0, 10)}`;

    if (format === 'pdf') {
      const buffer = await buildPdfBuffer({
        title,
        subtitle: `Generated by ${req.user.username} on ${new Date().toISOString()} | Demo records are labeled simulated`,
        summaryItems,
        rows,
        columns,
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
      return res.send(buffer);
    }

    const csv = toCsv(rows, columns);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
};

module.exports = { exportReport };
