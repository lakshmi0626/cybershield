const { sequelize } = require('../config/database');
const Role = require('./Role');
const User = require('./User');
const UserSession = require('./UserSession');
const LoginAttempt = require('./LoginAttempt');
const SecurityEvent = require('./SecurityEvent');
const SecurityAlert = require('./SecurityAlert');
const AnomalyPrediction = require('./AnomalyPrediction');
const InvestigationNote = require('./InvestigationNote');
const AuditLog = require('./AuditLog');
const Notification = require('./Notification');
const SystemSetting = require('./SystemSetting');
const PasswordResetToken = require('./PasswordResetToken');

// Role <-> User
Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });

// User <-> UserSession
User.hasMany(UserSession, { foreignKey: 'user_id', as: 'sessions' });
UserSession.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User <-> LoginAttempt
User.hasMany(LoginAttempt, { foreignKey: 'user_id', as: 'loginAttempts' });
LoginAttempt.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
LoginAttempt.belongsTo(UserSession, { foreignKey: 'session_id', as: 'session' });

// SecurityEvent associations
User.hasMany(SecurityEvent, { foreignKey: 'user_id', as: 'securityEvents' });
SecurityEvent.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
SecurityEvent.belongsTo(LoginAttempt, { foreignKey: 'login_attempt_id', as: 'loginAttempt' });

// SecurityAlert associations
User.hasMany(SecurityAlert, { foreignKey: 'user_id', as: 'alerts' });
SecurityAlert.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
SecurityAlert.belongsTo(User, { foreignKey: 'assigned_to', as: 'assignee' });
SecurityAlert.belongsTo(SecurityEvent, { foreignKey: 'security_event_id', as: 'securityEvent' });

// InvestigationNote associations
SecurityAlert.hasMany(InvestigationNote, { foreignKey: 'alert_id', as: 'notes' });
InvestigationNote.belongsTo(SecurityAlert, { foreignKey: 'alert_id', as: 'alert' });
InvestigationNote.belongsTo(User, { foreignKey: 'author_id', as: 'author' });

// AnomalyPrediction associations
User.hasMany(AnomalyPrediction, { foreignKey: 'user_id', as: 'anomalyPredictions' });
AnomalyPrediction.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
AnomalyPrediction.belongsTo(LoginAttempt, { foreignKey: 'login_attempt_id', as: 'loginAttempt' });

// AuditLog associations
AuditLog.belongsTo(User, { foreignKey: 'actor_id', as: 'actor' });

// Notification associations
User.hasMany(Notification, { foreignKey: 'user_id', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Notification.belongsTo(SecurityAlert, { foreignKey: 'related_alert_id', as: 'alert' });

// SystemSetting associations
SystemSetting.belongsTo(User, { foreignKey: 'updated_by', as: 'updater' });

// PasswordResetToken associations
User.hasMany(PasswordResetToken, { foreignKey: 'user_id', as: 'resetTokens' });
PasswordResetToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  sequelize,
  Role,
  User,
  UserSession,
  LoginAttempt,
  SecurityEvent,
  SecurityAlert,
  AnomalyPrediction,
  InvestigationNote,
  AuditLog,
  Notification,
  SystemSetting,
  PasswordResetToken,
};
