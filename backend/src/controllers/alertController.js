const { Op } = require('sequelize');
const { v4: uuidv4 } = require('uuid');
const {
  SecurityAlert,
  SecurityEvent,
  InvestigationNote,
  User,
} = require('../models');
const { parsePagination, formatPaginatedResponse } = require('../utils/pagination');
const { AppError } = require('../utils/errors');
const { emitToSoc } = require('../services/socketService');
const { logAudit } = require('../services/auditService');

const listAlerts = async (req, res, next) => {
  try {
    const { page, limit, offset } = parsePagination(req.query, 20);
    const { status, severity, category, search, sortBy = 'detectedAt', sortOrder = 'DESC' } = req.query;

    const where = {};
    if (status && ['New', 'Investigating', 'Resolved', 'False Positive'].includes(status)) {
      where.status = status;
    }
    if (severity && ['low', 'medium', 'high', 'critical'].includes(severity)) {
      where.severity = severity;
    }
    if (category) {
      where.category = category;
    }
    if (search) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { alertCode: { [Op.like]: q } },
        { title: { [Op.like]: q } },
        { description: { [Op.like]: q } },
        { category: { [Op.like]: q } },
      ];
    }

    const allowedSorts = ['detectedAt', 'riskScore', 'severity', 'status', 'alertCode'];
    const orderCol = allowedSorts.includes(sortBy) ? sortBy : 'detectedAt';
    const orderDir = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const { rows, count } = await SecurityAlert.findAndCountAll({
      where,
      limit,
      offset,
      order: [[orderCol, orderDir]],
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'fullName', 'email'] },
        { model: User, as: 'assignee', attributes: ['id', 'username', 'fullName'] },
      ],
    });

    res.json(formatPaginatedResponse(rows, count, page, limit));
  } catch (err) {
    next(err);
  }
};

const getAlertById = async (req, res, next) => {
  try {
    const alert = await SecurityAlert.findByPk(req.params.id, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'fullName', 'email', 'department', 'riskScore'] },
        { model: User, as: 'assignee', attributes: ['id', 'username', 'fullName'] },
        { model: SecurityEvent, as: 'securityEvent' },
        {
          model: InvestigationNote,
          as: 'notes',
          include: [{ model: User, as: 'author', attributes: ['id', 'username', 'fullName'] }],
        },
      ],
      order: [[{ model: InvestigationNote, as: 'notes' }, 'createdAt', 'DESC']],
    });

    if (!alert) return next(new AppError('Security alert not found.', 404, 'NOT_FOUND'));
    return res.json(alert);
  } catch (err) {
    return next(err);
  }
};

const updateAlertStatus = async (req, res, next) => {
  try {
    const alert = await SecurityAlert.findByPk(req.params.id);
    if (!alert) return next(new AppError('Security alert not found.', 404, 'NOT_FOUND'));

    const { status, assignedTo, resolutionSummary } = req.body;
    const prevStatus = alert.status;
    const updates = {};

    if (status) {
      updates.status = status;
      if (status === 'Resolved' || status === 'False Positive') {
        updates.resolvedAt = new Date();
      } else {
        updates.resolvedAt = null;
      }
    }
    if (assignedTo !== undefined) {
      updates.assignedTo = assignedTo || null;
    }
    if (resolutionSummary !== undefined) {
      updates.resolutionSummary = resolutionSummary;
    }

    await alert.update(updates);

    await logAudit({
      req,
      action: 'ALERT_STATUS_UPDATED',
      resourceType: 'security_alert',
      resourceId: alert.id,
      details: { alertCode: alert.alertCode, from: prevStatus, to: alert.status, assignedTo: alert.assignedTo },
    });

    const refreshed = await SecurityAlert.findByPk(alert.id, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'fullName'] },
        { model: User, as: 'assignee', attributes: ['id', 'username', 'fullName'] },
      ],
    });

    emitToSoc('alert:updated', refreshed.toJSON());
    return res.json(refreshed);
  } catch (err) {
    return next(err);
  }
};

const addAlertNote = async (req, res, next) => {
  try {
    const alert = await SecurityAlert.findByPk(req.params.id);
    if (!alert) return next(new AppError('Security alert not found.', 404, 'NOT_FOUND'));

    const note = await InvestigationNote.create({
      id: uuidv4(),
      alertId: alert.id,
      authorId: req.user.id,
      content: req.body.content.trim(),
      noteType: req.body.noteType || 'investigation',
    });

    await logAudit({
      req,
      action: 'INVESTIGATION_NOTE_ADDED',
      resourceType: 'security_alert',
      resourceId: alert.id,
      details: { alertCode: alert.alertCode, noteId: note.id },
    });

    const populated = await InvestigationNote.findByPk(note.id, {
      include: [{ model: User, as: 'author', attributes: ['id', 'username', 'fullName'] }],
    });

    return res.status(201).json(populated);
  } catch (err) {
    return next(err);
  }
};

module.exports = { listAlerts, getAlertById, updateAlertStatus, addAlertNote };
