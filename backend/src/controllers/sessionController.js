const { UserSession, User } = require('../models');
const { isPrivileged } = require('../middleware/auth');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');
const { AppError } = require('../utils/errors');
const { logAudit } = require('../services/auditService');

const listSessions = async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 25);
    const { isActive } = req.query;

    const where = {};
    if (!isPrivileged(req.userRole)) {
      where.userId = req.user.id;
    }
    if (isActive === 'true') where.isActive = true;
    else if (isActive === 'false') where.isActive = false;

    const { rows, count } = await UserSession.findAndCountAll({
      where,
      limit,
      offset,
      order: [['lastActivityAt', 'DESC']],
      attributes: { exclude: ['tokenJti'] },
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'fullName', 'email', 'department'] }],
    });

    const data = rows.map((row) => ({
      ...row.toJSON(),
      isCurrent: req.session && row.id === req.session.id,
    }));

    res.json(formatPaginatedResponse(data, count, page, limit));
  } catch (err) {
    next(err);
  }
};

const revokeSession = async (req, res, next) => {
  try {
    const session = await UserSession.findByPk(req.params.id);
    if (!session) return next(new AppError('Session not found.', 404, 'NOT_FOUND'));

    if (!isPrivileged(req.userRole) && session.userId !== req.user.id) {
      return next(new AppError('You can only revoke your own sessions.', 403, 'FORBIDDEN'));
    }

    await session.update({ isActive: false, revokedAt: new Date() });

    await logAudit({
      req,
      action: 'SESSION_REVOKED',
      resourceType: 'session',
      resourceId: session.id,
      details: { targetUserId: session.userId },
    });

    return res.json({ message: 'Session revoked successfully.', id: session.id });
  } catch (err) {
    return next(err);
  }
};

module.exports = { listSessions, revokeSession };
