const express = require('express');
const reportController = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('super_admin', 'security_analyst'));
router.get('/:type/export', reportController.exportReport);

module.exports = router;
