const express = require('express');
const securityEventController = require('../controllers/securityEventController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('super_admin', 'security_analyst'));
router.get('/', securityEventController.listSecurityEvents);

module.exports = router;
