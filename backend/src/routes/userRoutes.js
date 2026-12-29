const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/roles', authorize('super_admin', 'security_analyst'), userController.listRoles);
router.get('/', authorize('super_admin', 'security_analyst'), userController.listUsers);
router.get('/:id', userController.getUserById);

router.patch(
  '/:id',
  [
    body('fullName').optional().trim().isLength({ min: 2, max: 120 }),
    body('department').optional().trim().isLength({ min: 1, max: 100 }),
    body('status').optional().isIn(['active', 'suspended', 'locked']),
    body('roleName').optional().isIn(['super_admin', 'security_analyst', 'registered_user']),
    body('unlockAccount').optional().isBoolean(),
  ],
  validateRequest,
  userController.updateUser
);

router.delete('/:id', authorize('super_admin'), userController.deleteUser);

module.exports = router;
