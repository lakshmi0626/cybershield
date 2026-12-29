const { v4: uuidv4 } = require('uuid');
const { Notification } = require('../models');
const { emitToSoc, emitToUser, emitToRole } = require('./socketService');

const createNotification = async ({
  userId = null,
  targetRole = null,
  title,
  message,
  type = 'info',
  severity = 'low',
  relatedAlertId = null,
}) => {
  const notif = await Notification.create({
    id: uuidv4(),
    userId,
    targetRole,
    title,
    message,
    type,
    severity,
    relatedAlertId,
    isRead: false,
  });

  if (userId) {
    emitToUser(userId, 'notification:new', notif.toJSON());
  }
  if (targetRole === 'super_admin' || targetRole === 'security_analyst') {
    emitToSoc('notification:new', notif.toJSON());
  } else if (targetRole) {
    emitToRole(targetRole, 'notification:new', notif.toJSON());
  }

  return notif;
};

module.exports = { createNotification };
