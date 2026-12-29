const express = require('express');
const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const loginRoutes = require('./loginRoutes');
const securityEventRoutes = require('./securityEventRoutes');
const sessionRoutes = require('./sessionRoutes');
const alertRoutes = require('./alertRoutes');
const userRoutes = require('./userRoutes');
const aiRoutes = require('./aiRoutes');
const auditRoutes = require('./auditRoutes');
const notificationRoutes = require('./notificationRoutes');
const reportRoutes = require('./reportRoutes');
const settingsRoutes = require('./settingsRoutes');
const aiClient = require('../services/aiClient');

const router = express.Router();

router.get('/health', async (_req, res) => {
  const ai = await aiClient.getAiHealth();
  res.json({
    status: 'ok',
    service: 'cybershield-backend',
    timestamp: new Date().toISOString(),
    uptimeSec: Math.round(process.uptime()),
    aiService: ai.reachable ? 'online' : 'fallback_mode',
  });
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/logins', loginRoutes);
router.use('/security-events', securityEventRoutes);
router.use('/sessions', sessionRoutes);
router.use('/alerts', alertRoutes);
router.use('/users', userRoutes);
router.use('/ai', aiRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingsRoutes);

module.exports = router;
