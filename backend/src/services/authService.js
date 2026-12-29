const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/env');
const {
  User,
  Role,
  UserSession,
  LoginAttempt,
  PasswordResetToken,
  SystemSetting,
} = require('../models');
const { AppError } = require('../utils/errors');
const { parseUserAgent } = require('../utils/parseUserAgent');
const { lookupIpLocation } = require('../utils/geoLookup');
const { evaluateLoginRisk, recordSecurityOutcome } = require('./detectionEngine');
const { emitToSoc } = require('./socketService');
const { createNotification } = require('./notificationService');
const { logAudit } = require('./auditService');

const getLockoutSettings = async () => {
  const setting = await SystemSetting.findOne({ where: { settingKey: 'auth_lockout' } });
  const defaults = {
    maxFailedAttempts: env.security.maxFailedAttempts,
    lockoutDurationMinutes: env.security.lockoutDurationMinutes,
    sessionTimeoutHours: 8,
  };
  return setting && setting.settingValue ? { ...defaults, ...setting.settingValue } : defaults;
};

const extractClientIp = (req) =>
  String(req.headers['x-forwarded-for'] || req.ip || '127.0.0.1').split(',')[0].trim();

const registerUser = async ({ username, email, password, fullName, department }, req) => {
  const existingEmail = await User.findOne({ where: { email: email.toLowerCase() } });
  if (existingEmail) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }
  const existingUsername = await User.findOne({ where: { username: username.toLowerCase() } });
  if (existingUsername) {
    throw new AppError('This username is already taken.', 409, 'USERNAME_EXISTS');
  }

  let role = await Role.findOne({ where: { name: 'registered_user' } });
  if (!role) {
    role = await Role.create({
      id: uuidv4(),
      name: 'registered_user',
      description: 'Registered user role',
      permissions: ['self:read', 'self:write', 'sessions:self', 'notifications:self'],
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    id: uuidv4(),
    username: username.toLowerCase().trim(),
    email: email.toLowerCase().trim(),
    passwordHash,
    fullName: fullName.trim(),
    department: (department || 'General').trim(),
    roleId: role.id,
    status: 'active',
    isSimulated: false,
  });

  await logAudit({
    req,
    actorId: user.id,
    actorUsername: user.username,
    actorRole: role.name,
    action: 'USER_REGISTERED',
    resourceType: 'user',
    resourceId: user.id,
    details: { email: user.email, department: user.department },
  });

  return User.findByPk(user.id, {
    include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'permissions'] }],
  });
};

const loginUser = async ({ identifier, password, locationOverride }, req) => {
  const now = new Date();
  const ipAddress = extractClientIp(req);
  const deviceInfo = parseUserAgent(req.headers['user-agent']);
  const locationInfo = lookupIpLocation(ipAddress, locationOverride);
  const normalizedIdentifier = String(identifier || '').trim().toLowerCase();

  const user = await User.scope('withPassword').findOne({
    where: normalizedIdentifier.includes('@')
      ? { email: normalizedIdentifier }
      : { username: normalizedIdentifier },
    include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'permissions'] }],
  });

  const lockoutCfg = await getLockoutSettings();

  if (!user) {
    const evaluation = await evaluateLoginRisk({
      user: null,
      username: normalizedIdentifier || 'unknown',
      ipAddress,
      locationInfo,
      deviceInfo,
      isPasswordValid: false,
      now,
      runAiCheck: false,
    });

    const attempt = await LoginAttempt.create({
      id: uuidv4(),
      userId: null,
      username: normalizedIdentifier || 'unknown',
      ipAddress,
      userAgent: deviceInfo.userAgent,
      browser: deviceInfo.browser,
      os: deviceInfo.os,
      deviceType: deviceInfo.deviceType,
      deviceFingerprint: deviceInfo.deviceFingerprint,
      location: locationInfo.location,
      countryCode: locationInfo.countryCode,
      status: 'failed',
      failureReason: 'Account not found',
      riskScore: evaluation.riskScore,
      riskLevel: evaluation.riskLevel,
      riskFactors: evaluation.riskFactors,
      isSimulated: false,
    });

    emitToSoc('login:new', attempt.toJSON());
    throw new AppError('Invalid username/email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (user.status === 'suspended') {
    throw new AppError('Account is suspended. Contact a CyberShield administrator.', 403, 'ACCOUNT_SUSPENDED');
  }

  // Check active lockout
  if (user.lockoutUntil && new Date(user.lockoutUntil) > now) {
    const attempt = await LoginAttempt.create({
      id: uuidv4(),
      userId: user.id,
      username: user.username,
      ipAddress,
      userAgent: deviceInfo.userAgent,
      browser: deviceInfo.browser,
      os: deviceInfo.os,
      deviceType: deviceInfo.deviceType,
      deviceFingerprint: deviceInfo.deviceFingerprint,
      location: locationInfo.location,
      countryCode: locationInfo.countryCode,
      status: 'locked',
      failureReason: 'Account temporarily locked due to repeated failed attempts',
      riskScore: 82,
      riskLevel: 'high',
      riskFactors: [{ rule: 'account_locked', label: 'Attempted login during active lockout', weight: 82 }],
      isSimulated: false,
    });
    emitToSoc('login:new', attempt.toJSON());
    throw new AppError(
      `Account is temporarily locked until ${new Date(user.lockoutUntil).toISOString()}.`,
      423,
      'ACCOUNT_LOCKED'
    );
  }

  // Clear expired lockout automatically
  if (user.lockoutUntil && new Date(user.lockoutUntil) <= now) {
    user.status = 'active';
    user.lockoutUntil = null;
    user.failedLoginAttempts = 0;
  }

  const isPasswordValid = await bcrypt.compare(String(password || ''), user.passwordHash);
  const evaluation = await evaluateLoginRisk({
    user,
    username: user.username,
    ipAddress,
    locationInfo,
    deviceInfo,
    isPasswordValid,
    now,
    runAiCheck: true,
  });

  if (!isPasswordValid) {
    const newFailed = (user.failedLoginAttempts || 0) + 1;
    let shouldLock = false;
    let lockoutUntil = null;

    if (newFailed >= lockoutCfg.maxFailedAttempts) {
      shouldLock = true;
      lockoutUntil = new Date(now.getTime() + lockoutCfg.lockoutDurationMinutes * 60 * 1000);
    }

    await user.update({
      failedLoginAttempts: newFailed,
      status: shouldLock ? 'locked' : user.status,
      lockoutUntil,
      riskScore: Math.max(user.riskScore || 0, evaluation.riskScore),
    });

    const attempt = await LoginAttempt.create({
      id: uuidv4(),
      userId: user.id,
      username: user.username,
      ipAddress,
      userAgent: deviceInfo.userAgent,
      browser: deviceInfo.browser,
      os: deviceInfo.os,
      deviceType: deviceInfo.deviceType,
      deviceFingerprint: deviceInfo.deviceFingerprint,
      location: locationInfo.location,
      countryCode: locationInfo.countryCode,
      status: shouldLock ? 'locked' : 'failed',
      failureReason: shouldLock ? 'Account locked after exceeding failed login limit' : 'Invalid password',
      riskScore: shouldLock ? Math.max(evaluation.riskScore, 80) : evaluation.riskScore,
      riskLevel: shouldLock ? 'high' : evaluation.riskLevel,
      riskFactors: evaluation.riskFactors,
      isSimulated: false,
    });

    emitToSoc('login:new', attempt.toJSON());
    await recordSecurityOutcome({ user, loginAttempt: attempt, evaluation });

    if (shouldLock) {
      await createNotification({
        targetRole: 'security_analyst',
        title: `Account Locked: ${user.username}`,
        message: `Locked for ${lockoutCfg.lockoutDurationMinutes}m after ${newFailed} failed attempts.`,
        type: 'security',
        severity: 'high',
      });
      await logAudit({
        req,
        actorId: user.id,
        actorUsername: user.username,
        actorRole: user.role ? user.role.name : 'registered_user',
        action: 'ACCOUNT_LOCKED',
        resourceType: 'user',
        resourceId: user.id,
        status: 'warning',
        details: { failedAttempts: newFailed, lockoutMinutes: lockoutCfg.lockoutDurationMinutes },
      });
      throw new AppError(
        `Account locked after ${newFailed} failed attempts. Try again in ${lockoutCfg.lockoutDurationMinutes} minutes.`,
        423,
        'ACCOUNT_LOCKED'
      );
    }

    throw new AppError('Invalid username/email or password.', 401, 'INVALID_CREDENTIALS');
  }

  // Password is valid -> create JWT + tracked session
  const jti = uuidv4();
  const expiresAt = new Date(now.getTime() + (lockoutCfg.sessionTimeoutHours || 8) * 60 * 60 * 1000);
  const roleName = user.role ? user.role.name : 'registered_user';

  const token = jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: roleName,
      jti,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  const session = await UserSession.create({
    id: uuidv4(),
    userId: user.id,
    tokenJti: jti,
    ipAddress,
    userAgent: deviceInfo.userAgent,
    browser: deviceInfo.browser,
    os: deviceInfo.os,
    deviceType: deviceInfo.deviceType,
    deviceFingerprint: deviceInfo.deviceFingerprint,
    location: locationInfo.location,
    isActive: true,
    lastActivityAt: now,
    expiresAt,
  });

  const attemptStatus = evaluation.riskScore >= 70 ? 'suspicious' : 'success';
  const attempt = await LoginAttempt.create({
    id: uuidv4(),
    userId: user.id,
    username: user.username,
    ipAddress,
    userAgent: deviceInfo.userAgent,
    browser: deviceInfo.browser,
    os: deviceInfo.os,
    deviceType: deviceInfo.deviceType,
    deviceFingerprint: deviceInfo.deviceFingerprint,
    location: locationInfo.location,
    countryCode: locationInfo.countryCode,
    status: attemptStatus,
    riskScore: evaluation.riskScore,
    riskLevel: evaluation.riskLevel,
    riskFactors: evaluation.riskFactors,
    sessionId: session.id,
    isSimulated: false,
  });

  // Update user's known devices, locations, and last login metadata
  const knownDevices = Array.isArray(user.knownDevices) ? [...user.knownDevices] : [];
  const deviceKey = `${deviceInfo.browser}-${deviceInfo.os}-${deviceInfo.deviceType}`.toLowerCase();
  if (!knownDevices.includes(deviceKey)) knownDevices.push(deviceKey);

  const knownLocations = Array.isArray(user.knownLocations) ? [...user.knownLocations] : [];
  if (locationInfo.location && !knownLocations.includes(locationInfo.location)) {
    knownLocations.push(locationInfo.location);
  }

  await user.update({
    failedLoginAttempts: 0,
    lockoutUntil: null,
    status: 'active',
    lastLoginAt: now,
    lastLoginIp: ipAddress,
    knownDevices: knownDevices.slice(-10),
    knownLocations: knownLocations.slice(-10),
    riskScore: Math.round((user.riskScore * 0.4) + (evaluation.riskScore * 0.6)),
  });

  emitToSoc('login:new', attempt.toJSON());
  await recordSecurityOutcome({ user, loginAttempt: attempt, evaluation });

  await logAudit({
    req,
    actorId: user.id,
    actorUsername: user.username,
    actorRole: roleName,
    action: 'USER_LOGIN',
    resourceType: 'session',
    resourceId: session.id,
    details: { riskScore: evaluation.riskScore, status: attemptStatus, location: locationInfo.location },
  });

  const safeUser = user.toJSON();
  delete safeUser.passwordHash;

  return {
    token,
    expiresAt,
    sessionId: session.id,
    riskEvaluation: {
      riskScore: evaluation.riskScore,
      riskLevel: evaluation.riskLevel,
      riskFactors: evaluation.riskFactors,
    },
    user: {
      ...safeUser,
      roleName,
    },
  };
};

const logoutUser = async (req) => {
  if (req.session) {
    await req.session.update({ isActive: false, revokedAt: new Date() });
  }
  await logAudit({
    req,
    action: 'USER_LOGOUT',
    resourceType: 'session',
    resourceId: req.session ? req.session.id : null,
  });
};

const initiatePasswordReset = async (email, req) => {
  const user = await User.findOne({ where: { email: String(email || '').toLowerCase().trim() } });
  if (!user) {
    // Generic message prevents account enumeration
    return {
      message: 'If an account with that email exists, a password reset link has been generated.',
      resetToken: null,
    };
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + env.jwt.resetTokenExpiryMinutes * 60 * 1000);

  await PasswordResetToken.create({
    id: uuidv4(),
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  await logAudit({
    req,
    actorId: user.id,
    actorUsername: user.username,
    action: 'PASSWORD_RESET_REQUESTED',
    resourceType: 'user',
    resourceId: user.id,
  });

  // In production this token would be sent via email/SMTP.
  // In non-production demo mode we return it so evaluators can complete the flow end-to-end.
  return {
    message: 'If an account with that email exists, a password reset token has been generated.',
    resetToken: env.isProd ? undefined : rawToken,
    expiresAt: env.isProd ? undefined : expiresAt,
  };
};

const resetPassword = async ({ token, newPassword }, req) => {
  const tokenHash = crypto.createHash('sha256').update(String(token || '').trim()).digest('hex');
  const record = await PasswordResetToken.findOne({ where: { tokenHash } });

  if (!record || record.usedAt || new Date(record.expiresAt) < new Date()) {
    throw new AppError('Password reset token is invalid or expired.', 400, 'INVALID_RESET_TOKEN');
  }

  const user = await User.scope('withPassword').findByPk(record.userId);
  if (!user) {
    throw new AppError('Associated account not found.', 404, 'USER_NOT_FOUND');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await user.update({
    passwordHash,
    failedLoginAttempts: 0,
    lockoutUntil: null,
    status: user.status === 'locked' ? 'active' : user.status,
  });

  await record.update({ usedAt: new Date() });
  // Invalidate existing sessions after password change
  await UserSession.update({ isActive: false, revokedAt: new Date() }, { where: { userId: user.id, isActive: true } });

  await logAudit({
    req,
    actorId: user.id,
    actorUsername: user.username,
    action: 'PASSWORD_RESET_COMPLETED',
    resourceType: 'user',
    resourceId: user.id,
  });

  return { message: 'Password has been reset successfully. Please sign in with your new password.' };
};

module.exports = { registerUser, loginUser, logoutUser, initiatePasswordReset, resetPassword };
