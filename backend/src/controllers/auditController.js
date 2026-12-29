const { Op } = require('sequelize');
const { AuditLog } = require('../models');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');

const listAuditLogs = async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 25);
    const { action, resourceType, search } = req.query;

    const where = {};
    if (action) where.action = action;
    if (resourceType) where.resourceType = resourceType;
    if (search) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { actorUsername: { [Op.like]: q } },
        { action: { [Op.like]: q } },
        { resourceType: { [Op.like]: q } },
        { ipAddress: { [Op.like]: q } },
      ];
    }

    const { rows, count } = await AuditLog.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    res.json(formatPaginatedResponse(rows, count, page, limit));
  } catch (err) {
    next(err);
  }
};

module.exports = { listAuditLogs };
