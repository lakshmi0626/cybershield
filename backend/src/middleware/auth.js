const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User, Role, UserSession } = require('../models');
const { AppError } = require('../utils/errors');

const authenticate = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return next(new AppError('Authentication token is required.', 401, 'AUTH_REQUIRED'));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwt.secret);
    } catch (_err) {
      return next(new AppError('Invalid or expired authentication token.', 401, 'INVALID_TOKEN'));
    }

    // Verify session is still active (supports immediate logout/revocation)
    const session = await UserSession.findOne({
      where: { tokenJti: decoded.jti, userId: decoded.sub, isActive: true },
    });

    if (!session || (session.expiresAt && new Date(session.expiresAt) < new Date())) {
      return next(new AppError('Session has expired or been revoked.', 401, 'SESSION_REVOKED'));
    }

    const user = await User.findByPk(decoded.sub, {
      include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'permissions'] }],
    });

    if (!user) {
      return next(new AppError('User account not found.', 401, 'USER_NOT_FOUND'));
    }

    if (user.status === 'suspended') {
      return next(new AppError('Account is suspended. Contact an administrator.', 403, 'ACCOUNT_SUSPENDED'));
    }

    // Update last activity timestamp asynchronously without blocking response
    session.update({ lastActivityAt: new Date() }).catch(() => {});

    req.user = user;
    req.userRole = user.role ? user.role.name : 'registered_user';
    req.session = session;
    req.tokenJti = decoded.jti;
    return next();
  } catch (err) {
    return next(err);
  }
};

const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'AUTH_REQUIRED'));
  }
  if (!allowedRoles.includes(req.userRole)) {
    return next(
      new AppError(
        'Insufficient permissions to access this resource.',
        403,
        'FORBIDDEN'
      )
    );
  }
  return next();
};

const isPrivileged = (role) => role === 'super_admin' || role === 'security_analyst';

module.exports = { authenticate, authorize, isPrivileged };
