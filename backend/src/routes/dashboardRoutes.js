const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('super_admin', 'security_analyst'));

router.get('/overview', dashboardController.getOverview);
router.get('/login-trends', dashboardController.getLoginTrends);
router.get('/threat-distribution', dashboardController.getThreatDistribution);

module.exports = router;
