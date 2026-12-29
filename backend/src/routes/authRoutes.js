const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiters');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  [
    body('username').trim().isLength({ min: 3, max: 60 }).matches(/^[a-zA-Z0-9._-]+$/).withMessage('Username must be 3-60 chars (letters, digits, ., _, -).'),
    body('email').trim().isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters.'),
    body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required.'),
    body('department').optional().trim().isLength({ max: 100 }),
  ],
  validateRequest,
  authController.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('password').notEmpty().withMessage('Password is required.'),
    body().custom((val) => {
      if (!val.identifier && !val.email && !val.username) {
        throw new Error('Username or email is required.');
      }
      return true;
    }),
  ],
  validateRequest,
  authController.login
);

router.post('/logout', authenticate, authController.logout);

router.post(
  '/forgot-password',
  authLimiter,
  [body('email').trim().isEmail().withMessage('Valid email is required.')],
  validateRequest,
  authController.forgotPassword
);

router.post(
  '/reset-password',
  authLimiter,
  [
    body('token').trim().notEmpty().withMessage('Reset token is required.'),
    body('newPassword').isLength({ min: 8, max: 128 }).withMessage('New password must be at least 8 characters.'),
  ],
  validateRequest,
  authController.resetPassword
);

router.get('/me', authenticate, authController.me);

module.exports = router;
