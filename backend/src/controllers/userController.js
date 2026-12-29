const { Op } = require('sequelize');
const { User, Role, UserSession, LoginAttempt } = require('../models');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');
const { AppError } = require('../utils/errors');
const { logAudit } = require('../services/auditService');

const listUsers = async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 20);
    const { search, role, status, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;

    const where = {};
    if (status && ['active', 'suspended', 'locked'].includes(status)) where.status = status;
    if (search) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { username: { [Op.like]: q } },
        { email: { [Op.like]: q } },
        { fullName: { [Op.like]: q } },
        { department: { [Op.like]: q } },
      ];
    }

    const roleWhere = role ? { name: role } : undefined;
    const allowedSorts = ['createdAt', 'username', 'riskScore', 'lastLoginAt', 'status'];
    const orderCol = allowedSorts.includes(sortBy) ? sortBy : 'createdAt';
    const orderDir = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const { rows, count } = await User.findAndCountAll({
      where,
      limit,
      offset,
      order: [[orderCol, orderDir]],
      include: [
        {
          model: Role,
          as: 'role',
          attributes: ['id', 'name', 'description'],
          ...(roleWhere ? { where: roleWhere } : {}),
        },
      ],
    });

    res.json(formatPaginatedResponse(rows, count, page, limit));
  } catch (err) {
    next(err);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const isSelf = req.user.id === req.params.id;
    const canView = req.userRole === 'super_admin' || req.userRole === 'security_analyst' || isSelf;
    if (!canView) return next(new AppError('Forbidden.', 403, 'FORBIDDEN'));

    const user = await User.findByPk(req.params.id, {
      include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'description'] }],
    });
    if (!user) return next(new AppError('User not found.', 404, 'NOT_FOUND'));

    const [sessions, recentLogins] = await Promise.all([
      UserSession.findAll({
        where: { userId: user.id },
        order: [['lastActivityAt', 'DESC']],
        limit: 10,
        attributes: { exclude: ['tokenJti'] },
      }),
      LoginAttempt.findAll({
        where: { userId: user.id },
        order: [['createdAt', 'DESC']],
        limit: 15,
      }),
    ]);

    return res.json({ user, sessions, recentLogins });
  } catch (err) {
    return next(err);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
    });
    if (!user) return next(new AppError('User not found.', 404, 'NOT_FOUND'));

    const updates = {};
    const { fullName, department, status, roleName, unlockAccount } = req.body;

    if (fullName !== undefined) updates.fullName = fullName.trim();
    if (department !== undefined) updates.department = department.trim();

    // Only Super Admin can alter status or role assignments
    if (req.userRole === 'super_admin') {
      if (status && ['active', 'suspended', 'locked'].includes(status)) {
        updates.status = status;
        if (status === 'suspended') {
          await UserSession.update(
            { isActive: false, revokedAt: new Date() },
            { where: { userId: user.id, isActive: true } }
          );
        }
      }
      if (unlockAccount) {
        updates.status = 'active';
        updates.failedLoginAttempts = 0;
        updates.lockoutUntil = null;
      }
      if (roleName) {
        const role = await Role.findOne({ where: { name: roleName } });
        if (!role) return next(new AppError('Invalid role specified.', 400, 'INVALID_ROLE'));
        updates.roleId = role.id;
      }
    } else if (user.id !== req.user.id) {
      return next(new AppError('Forbidden.', 403, 'FORBIDDEN'));
    }

    await user.update(updates);

    await logAudit({
      req,
      action: 'USER_UPDATED',
      resourceType: 'user',
      resourceId: user.id,
      details: { updates: Object.keys(updates) },
    });

    const refreshed = await User.findByPk(user.id, {
      include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'description'] }],
    });
    return res.json(refreshed);
  } catch (err) {
    return next(err);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    if (req.user.id === req.params.id) {
      return next(new AppError('Administrators cannot delete their own active account.', 400, 'SELF_DELETE_BLOCKED'));
    }

    const user = await User.findByPk(req.params.id);
    if (!user) return next(new AppError('User not found.', 404, 'NOT_FOUND'));

    const deletedUsername = user.username;
    await user.destroy();

    await logAudit({
      req,
      action: 'USER_DELETED',
      resourceType: 'user',
      resourceId: req.params.id,
      status: 'warning',
      details: { deletedUsername },
    });

    return res.json({ message: 'User deleted successfully.', id: req.params.id });
  } catch (err) {
    return next(err);
  }
};

const listRoles = async (_req, res, next) => {
  try {
    const roles = await Role.findAll({ order: [['name', 'ASC']] });
    res.json(roles);
  } catch (err) {
    next(err);
  }
};

module.exports = { listUsers, getUserById, updateUser, deleteUser, listRoles };
