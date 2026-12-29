const express = require('express');
const { body } = require('express-validator');
const settingsController = require('../controllers/settingsController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate, authorize('super_admin'));
router.get('/', settingsController.listSettings);
router.put(
  '/:key',
  [body('value').isObject().withMessage('Setting value must be a JSON object.')],
  validateRequest,
  settingsController.updateSetting
);

module.exports = router;
