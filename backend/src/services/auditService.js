const { v4: uuidv4 } = require('uuid');
const { AuditLog } = require('../models');

const logAudit = async ({
  req = null,
  actorId = null,
  actorUsername = null,
  actorRole = null,
  action,
  resourceType,
  resourceId = null,
  status = 'success',
  details = {},
}) => {
  try {
    const resolvedActorId = actorId || (req && req.user ? req.user.id : null);
    const resolvedUsername = actorUsername || (req && req.user ? req.user.username : 'system');
    const resolvedRole = actorRole || (req && req.userRole ? req.userRole : 'system');
    const ipAddress = req
      ? String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim()
      : null;
    const userAgent = req ? String(req.headers['user-agent'] || '').slice(0, 500) : null;

    await AuditLog.create({
      id: uuidv4(),
      actorId: resolvedActorId,
      actorUsername: resolvedUsername,
      actorRole: resolvedRole,
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : null,
      ipAddress,
      userAgent,
      status,
      details,
    });
  } catch (err) {
    // Audit log failures should be surfaced to logs without crashing user workflows
    console.error('[AuditLog] Failed to record audit entry:', err.message);
  }
};

module.exports = { logAudit };
