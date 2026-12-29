const { Op } = require('sequelize');
const { LoginAttempt, User } = require('../models');
const { isPrivileged } = require('../middleware/auth');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');
const { AppError } = require('../utils/errors');

const listLogins = async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 20);
    const { status, riskLevel, search, startDate, endDate, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;

    const where = {};
    if (!isPrivileged(req.userRole)) {
      where.userId = req.user.id;
    }

    if (status && ['success', 'failed', 'locked', 'suspicious'].includes(status)) {
      where.status = status;
    }
    if (riskLevel && ['low', 'medium', 'high'].includes(riskLevel)) {
      where.riskLevel = riskLevel;
    }
    if (search) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { username: { [Op.like]: q } },
        { ipAddress: { [Op.like]: q } },
        { location: { [Op.like]: q } },
        { browser: { [Op.like]: q } },
      ];
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate);
      if (endDate) where.createdAt[Op.lte] = new Date(endDate);
    }

    const allowedSorts = ['createdAt', 'riskScore', 'username', 'status'];
    const orderCol = allowedSorts.includes(sortBy) ? sortBy : 'createdAt';
    const orderDir = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const { rows, count } = await LoginAttempt.findAndCountAll({
      where,
      limit,
      offset,
      order: [[orderCol, orderDir]],
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'fullName', 'department'] }],
    });

    res.json(formatPaginatedResponse(rows, count, page, limit));
  } catch (err) {
    next(err);
  }
};

const getLoginById = async (req, res, next) => {
  try {
    const attempt = await LoginAttempt.findByPk(req.params.id, {
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'fullName', 'email', 'department'] }],
    });
    if (!attempt) return next(new AppError('Login record not found.', 404, 'NOT_FOUND'));

    if (!isPrivileged(req.userRole) && attempt.userId !== req.user.id) {
      return next(new AppError('Forbidden.', 403, 'FORBIDDEN'));
    }

    return res.json(attempt);
  } catch (err) {
    return next(err);
  }
};

module.exports = { listLogins, getLoginById };
