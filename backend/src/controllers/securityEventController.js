const { Op } = require('sequelize');
const { SecurityEvent, User } = require('../models');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');

const listSecurityEvents = async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 20);
    const { severity, category, search } = req.query;

    const where = {};
    if (severity && ['low', 'medium', 'high', 'critical'].includes(severity)) {
      where.severity = severity;
    }
    if (category) {
      where.category = category;
    }
    if (search) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { title: { [Op.like]: q } },
        { description: { [Op.like]: q } },
        { ipAddress: { [Op.like]: q } },
        { location: { [Op.like]: q } },
      ];
    }

    const { rows, count } = await SecurityEvent.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'fullName', 'department'] }],
    });

    res.json(formatPaginatedResponse(rows, count, page, limit));
  } catch (err) {
    next(err);
  }
};

module.exports = { listSecurityEvents };
