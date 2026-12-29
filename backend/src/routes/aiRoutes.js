const express = require('express');
const { body } = require('express-validator');
const aiController = require('../controllers/aiController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate, authorize('super_admin', 'security_analyst'));

router.get('/status', aiController.getModelStatus);
router.get('/predictions', aiController.listPredictions);
router.post(
  '/detect-anomaly',
  [
    body('login_frequency_24h').optional().isFloat({ min: 0, max: 1000 }),
    body('failed_login_frequency_1h').optional().isFloat({ min: 0, max: 500 }),
    body('hour_of_day').optional().isFloat({ min: 0, max: 23.99 }),
    body('location_change_km').optional().isFloat({ min: 0, max: 25000 }),
    body('active_sessions_count').optional().isFloat({ min: 0, max: 100 }),
  ],
  validateRequest,
  aiController.detectAnomaly
);

module.exports = router;
