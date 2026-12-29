const { Op } = require('sequelize');
const { Notification } = require('../models');
const { isPrivileged } = require('../middleware/auth');
const { AppError } = require('../utils/errors');

const listNotifications = async (req, res, next) => {
  try {
    const roleFilter = isPrivileged(req.userRole)
      ? [{ targetRole: req.userRole }, { targetRole: 'security_analyst' }]
      : [{ targetRole: req.userRole }];

    const notifications = await Notification.findAll({
      where: {
        [Op.or]: [{ userId: req.user.id }, ...roleFilter],
      },
      order: [['createdAt', 'DESC']],
      limit: 30,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ data: notifications, unreadCount });
  } catch (err) {
    next(err);
  }
};

const markRead = async (req, res, next) => {
  try {
    const notif = await Notification.findByPk(req.params.id);
    if (!notif) return next(new AppError('Notification not found.', 404, 'NOT_FOUND'));

    await notif.update({ isRead: true });
    return res.json(notif);
  } catch (err) {
    return next(err);
  }
};

const markAllRead = async (req, res, next) => {
  try {
    await Notification.update(
      { isRead: true },
      {
        where: {
          isRead: false,
          [Op.or]: [{ userId: req.user.id }, { targetRole: req.userRole }],
        },
      }
    );
    res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listNotifications, markRead, markAllRead };
