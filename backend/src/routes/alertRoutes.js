const express = require('express');
const { body } = require('express-validator');
const alertController = require('../controllers/alertController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate, authorize('super_admin', 'security_analyst'));

router.get('/', alertController.listAlerts);
router.get('/:id', alertController.getAlertById);

router.patch(
  '/:id/status',
  [
    body('status').optional().isIn(['New', 'Investigating', 'Resolved', 'False Positive']).withMessage('Invalid status.'),
    body('assignedTo').optional({ nullable: true }).isString(),
    body('resolutionSummary').optional({ nullable: true }).isString().isLength({ max: 2000 }),
  ],
  validateRequest,
  alertController.updateAlertStatus
);

router.post(
  '/:id/notes',
  [
    body('content').trim().isLength({ min: 2, max: 3000 }).withMessage('Note content is required.'),
    body('noteType').optional().isIn(['investigation', 'escalation', 'resolution']),
  ],
  validateRequest,
  alertController.addAlertNote
);

module.exports = router;
