const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const env = require('../config/env');
const {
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
} = require('../models');

// Deterministic pseudo-random helper so demo datasets are reproducible
function createRng(seed = 202605) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

const DEPARTMENTS = [
  'Security Operations',
  'Platform Engineering',
  'Cloud Infrastructure',
  'Finance',
  'Human Resources',
  'Product',
  'Customer Support',
  'Legal & Compliance',
];

const FIRST_NAMES = [
  'Aarav', 'Maya', 'Rohan', 'Priya', 'Liam', 'Sophia', 'Noah', 'Zara', 'Arjun', 'Elena',
  'Vikram', 'Neha', 'Ethan', 'Ananya', 'Lucas', 'Isabella', 'Kabir', 'Olivia', 'Dev', 'Chloe',
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Verma', 'Nair', 'Carter', 'Bennett', 'Kapoor', 'Mehta', 'Foster', 'Hayes',
  'Reddy', 'Iyer', 'Brooks', 'Singh', 'Kulkarni', 'Morgan', 'Rao', 'Gupta', 'Reed', 'Collins',
];

const BROWSERS = ['Chrome', 'Firefox', 'Edge', 'Safari'];
const OS_LIST = ['Windows', 'macOS', 'Linux', 'Android', 'iOS'];
const DEVICES = ['Desktop', 'Desktop', 'Desktop', 'Mobile', 'Tablet'];
const LOCATIONS = [
  { name: 'Bengaluru, IN', code: 'IN', ipPrefix: '49.207.' },
  { name: 'Mumbai, IN', code: 'IN', ipPrefix: '103.21.' },
  { name: 'New Delhi, IN', code: 'IN', ipPrefix: '182.71.' },
  { name: 'London, GB', code: 'GB', ipPrefix: '81.142.' },
  { name: 'New York, US', code: 'US', ipPrefix: '198.51.' },
  { name: 'Singapore, SG', code: 'SG', ipPrefix: '118.200.' },
  { name: 'Frankfurt, DE', code: 'DE', ipPrefix: '185.22.' },
];

const DEFAULT_SETTINGS = [
  {
    settingKey: 'auth_lockout',
    settingValue: {
      maxFailedAttempts: env.security.maxFailedAttempts,
      lockoutDurationMinutes: env.security.lockoutDurationMinutes,
      sessionTimeoutHours: 8,
    },
    description: 'Configurable failed login threshold and lockout window.',
  },
  {
    settingKey: 'detection_rules',
    settingValue: {
      failedAttemptsWindowMinutes: 15,
      failedAttemptsThreshold: 3,
      rapidAttemptThreshold: 6,
      rapidAttemptWindowMinutes: 5,
      maxSimultaneousSessions: 3,
      unusualHourStart: 22,
      unusualHourEnd: 5,
      newDeviceWeight: 20,
      newLocationWeight: 25,
      rapidLocationChangeWeight: 30,
      unusualTimeWeight: 15,
      multipleFailuresWeight: 35,
      aiAnomalyBlendWeight: 0.4,
    },
    description: 'Rule-based suspicious login detection thresholds and risk weights.',
  },
  {
    settingKey: 'notifications',
    settingValue: {
      notifyOnHighRisk: true,
      notifyOnNewDevice: true,
      notifyOnAccountLockout: true,
      notifyOnAiAnomaly: true,
    },
    description: 'Alerting and real-time notification preferences.',
  },
];

async function ensureRolesAndSettings() {
  const roleDefs = [
    {
      name: 'super_admin',
      description: 'Complete platform access including user administration, settings, and audit logs.',
      permissions: ['*'],
    },
    {
      name: 'security_analyst',
      description: 'Monitor login activity, investigate threats, manage alerts, and generate reports.',
      permissions: [
        'dashboard:read',
        'logins:read',
        'events:read',
        'sessions:read',
        'alerts:read',
        'alerts:write',
        'ai:read',
        'ai:analyze',
        'reports:export',
        'users:read',
      ],
    },
    {
      name: 'registered_user',
      description: 'View personal login history, active sessions, notifications, and account security.',
      permissions: ['self:read', 'self:write', 'sessions:self', 'notifications:self'],
    },
  ];

  const roles = {};
  for (const def of roleDefs) {
    const [role] = await Role.findOrCreate({
      where: { name: def.name },
      defaults: { id: uuidv4(), ...def },
    });
    roles[def.name] = role;
  }

  for (const s of DEFAULT_SETTINGS) {
    await SystemSetting.findOrCreate({
      where: { settingKey: s.settingKey },
      defaults: { id: uuidv4(), ...s },
    });
  }

  return roles;
}

async function seedDemoData() {
  const roles = await ensureRolesAndSettings();

  const existingUsers = await User.count();
  if (existingUsers >= 90) {
    return { skipped: true, reason: 'Demo data already seeded', users: existingUsers };
  }

  const rng = createRng(20261229);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // Hash demo passwords once for performance while keeping real bcrypt hashes
  const adminHash = await bcrypt.hash(env.seed.adminPassword, 10);
  const analystHash = await bcrypt.hash(env.seed.analystPassword, 10);
  const userHash = await bcrypt.hash(env.seed.userPassword, 10);

  // 1. Create 100 registered users (3 primary role demo accounts + 97 simulated org users)
  const usersToCreate = [
    {
      id: uuidv4(),
      username: 'admin.cybershield',
      email: 'admin@cybershield.local',
      passwordHash: adminHash,
      fullName: 'Aarav Kulkarni',
      department: 'Security Operations',
      roleId: roles.super_admin.id,
      status: 'active',
      failedLoginAttempts: 0,
      lastLoginAt: new Date(now - 2 * 60 * 60 * 1000),
      lastLoginIp: '49.207.14.22',
      knownDevices: ['chrome-windows-desktop', 'safari-macos-desktop'],
      knownLocations: ['Bengaluru, IN', 'Local Network'],
      riskScore: 8,
      isSimulated: true,
    },
    {
      id: uuidv4(),
      username: 'analyst.soc',
      email: 'analyst@cybershield.local',
      passwordHash: analystHash,
      fullName: 'Maya Bennett',
      department: 'Security Operations',
      roleId: roles.security_analyst.id,
      status: 'active',
      failedLoginAttempts: 0,
      lastLoginAt: new Date(now - 45 * 60 * 1000),
      lastLoginIp: '103.21.88.14',
      knownDevices: ['firefox-linux-desktop', 'chrome-windows-desktop'],
      knownLocations: ['Mumbai, IN', 'Local Network'],
      riskScore: 14,
      isSimulated: true,
    },
    {
      id: uuidv4(),
      username: 'user.demo',
      email: 'user@cybershield.local',
      passwordHash: userHash,
      fullName: 'Rohan Sharma',
      department: 'Platform Engineering',
      roleId: roles.registered_user.id,
      status: 'active',
      failedLoginAttempts: 0,
      lastLoginAt: new Date(now - 3 * 60 * 60 * 1000),
      lastLoginIp: '49.207.110.5',
      knownDevices: ['chrome-windows-desktop'],
      knownLocations: ['Bengaluru, IN', 'Local Network'],
      riskScore: 18,
      isSimulated: true,
    },
  ];

  // Add 1 more analyst and 96 regular users -> total 100 users
  for (let i = 0; i < 97; i += 1) {
    const fn = FIRST_NAMES[i % FIRST_NAMES.length];
    const ln = LAST_NAMES[Math.floor(i / 5 + i) % LAST_NAMES.length];
    const idx = i + 1;
    const isExtraAnalyst = i < 2;
    const loc = pick(LOCATIONS);
    const highRiskRoll = rng();
    const riskScore =
      highRiskRoll > 0.88 ? 65 + Math.floor(rng() * 32) : highRiskRoll > 0.65 ? 30 + Math.floor(rng() * 32) : Math.floor(rng() * 26);

    usersToCreate.push({
      id: uuidv4(),
      username: `${fn.toLowerCase()}.${ln.toLowerCase()}${idx}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${idx}@sim.cybershield.local`,
      passwordHash: isExtraAnalyst ? analystHash : userHash,
      fullName: `${fn} ${ln}`,
      department: pick(DEPARTMENTS),
      roleId: isExtraAnalyst ? roles.security_analyst.id : roles.registered_user.id,
      status: highRiskRoll > 0.96 ? 'locked' : highRiskRoll > 0.93 ? 'suspended' : 'active',
      failedLoginAttempts: riskScore >= 70 ? 3 + Math.floor(rng() * 3) : Math.floor(rng() * 2),
      lastLoginAt: new Date(now - Math.floor(rng() * 14 * dayMs)),
      lastLoginIp: `${loc.ipPrefix}${10 + (i * 7) % 220}.${1 + Math.floor(rng() * 250)}`,
      knownDevices: [`${pick(BROWSERS).toLowerCase()}-${pick(OS_LIST).toLowerCase()}-${pick(DEVICES).toLowerCase()}`],
      knownLocations: [loc.name],
      riskScore,
      isSimulated: true,
    });
  }

  await User.bulkCreate(usersToCreate);

  // 2. Create 28 active sessions across users
  const sessions = [];
  for (let i = 0; i < 28; i += 1) {
    const u = usersToCreate[i % 25];
    const browser = pick(BROWSERS);
    const os = pick(OS_LIST);
    const deviceType = os === 'Android' || os === 'iOS' ? 'Mobile' : 'Desktop';
    const loc = LOCATIONS.find((l) => l.name === u.knownLocations[0]) || LOCATIONS[0];
    const createdAt = new Date(now - Math.floor(rng() * 18 * 60 * 60 * 1000));
    sessions.push({
      id: uuidv4(),
      userId: u.id,
      tokenJti: `sim-jti-${i}-${uuidv4().slice(0, 8)}`,
      ipAddress: `${loc.ipPrefix}${20 + i}.${10 + Math.floor(rng() * 200)}`,
      userAgent: `Mozilla/5.0 (${os}) ${browser}/131.0 CyberShield-Simulated`,
      browser,
      os,
      deviceType,
      deviceFingerprint: `sim-fp-${i % 10}`,
      location: loc.name,
      isActive: i < 22,
      lastActivityAt: new Date(now - Math.floor(rng() * 120 * 60 * 1000)),
      expiresAt: new Date(now + 8 * 60 * 60 * 1000),
      revokedAt: i >= 22 ? new Date(now - 30 * 60 * 1000) : null,
      createdAt,
      updatedAt: createdAt,
    });
  }
  await UserSession.bulkCreate(sessions);

  // 3. Create 500 login attempts over the past 30 days
  const loginAttempts = [];
  const highRiskAttempts = [];
  const failureReasons = [
    'Invalid password provided',
    'Account temporarily locked',
    'Expired verification session',
    'Unrecognized credential combination',
  ];

  for (let i = 0; i < 500; i += 1) {
    const u = usersToCreate[i % usersToCreate.length];
    const createdAt = new Date(now - Math.floor(rng() * 30 * dayMs));
    const browser = pick(BROWSERS);
    const os = pick(OS_LIST);
    const deviceType = os === 'Android' || os === 'iOS' ? 'Mobile' : pick(DEVICES);
    const loc = rng() > 0.16 ? (LOCATIONS.find((l) => l.name === u.knownLocations[0]) || LOCATIONS[0]) : pick(LOCATIONS);

    const statusRoll = rng();
    let status = 'success';
    let failureReason = null;
    let riskScore = 5 + Math.floor(rng() * 20);
    const riskFactors = [];

    if (statusRoll > 0.91) {
      status = 'suspicious';
      riskScore = 70 + Math.floor(rng() * 29);
      riskFactors.push(
        { rule: 'unusual_location', label: 'Unusual login location detected', weight: 25 },
        { rule: 'new_device', label: 'Unrecognized device fingerprint', weight: 20 },
        { rule: 'unusual_time', label: 'Off-hours login attempt', weight: 15 },
        { rule: 'rapid_attempts', label: 'Repeated authentication attempts in short window', weight: 20 }
      );
    } else if (statusRoll > 0.87) {
      status = 'locked';
      failureReason = 'Account locked after repeated failed attempts';
      riskScore = 78 + Math.floor(rng() * 20);
      riskFactors.push({ rule: 'multiple_failed', label: 'Exceeded failed attempt threshold', weight: 35 });
    } else if (statusRoll > 0.67) {
      status = 'failed';
      failureReason = pick(failureReasons);
      riskScore = 30 + Math.floor(rng() * 35);
      riskFactors.push({ rule: 'failed_auth', label: 'Failed authentication attempt', weight: 25 });
    } else if (rng() > 0.85) {
      riskScore = 32 + Math.floor(rng() * 25);
      riskFactors.push({ rule: 'new_device', label: 'New device sign-in', weight: 20 });
    }

    const riskLevel = riskScore >= 70 ? 'high' : riskScore >= 30 ? 'medium' : 'low';
    const attempt = {
      id: uuidv4(),
      userId: u.id,
      username: u.username,
      ipAddress: `${loc.ipPrefix}${12 + Math.floor(rng() * 200)}.${5 + Math.floor(rng() * 240)}`,
      userAgent: `Mozilla/5.0 (${os}) ${browser}/131.0`,
      browser,
      os,
      deviceType,
      deviceFingerprint: `fp-${u.username.slice(0, 6)}-${browser.toLowerCase()}`,
      location: loc.name,
      countryCode: loc.code,
      status,
      failureReason,
      riskScore,
      riskLevel,
      riskFactors,
      sessionId: status === 'success' && i < sessions.length ? sessions[i].id : null,
      isSimulated: true,
      createdAt,
      updatedAt: createdAt,
    };

    loginAttempts.push(attempt);
    if (riskScore >= 45 || status === 'suspicious' || status === 'locked') {
      highRiskAttempts.push(attempt);
    }
  }
  await LoginAttempt.bulkCreate(loginAttempts);

  // 4. Create 50 security events
  const eventTemplates = [
    { type: 'multiple_failed_logins', category: 'Multiple failed login attempts', title: 'Repeated Failed Authentication Burst' },
    { type: 'new_device_login', category: 'New device login', title: 'Sign-In From Unrecognized Device' },
    { type: 'unusual_location', category: 'Unusual login location', title: 'Unusual Geolocation Access Detected' },
    { type: 'rapid_location_change', category: 'Suspicious authentication behaviour', title: 'Rapid Location Change Between Logins' },
    { type: 'simultaneous_sessions', category: 'High-risk login', title: 'Excessive Concurrent Sessions' },
    { type: 'ai_anomaly_detected', category: 'Anomalous activity', title: 'Isolation Forest Behavioral Anomaly' },
  ];

  const securityEvents = [];
  for (let i = 0; i < 50; i += 1) {
    const attempt = highRiskAttempts[i % highRiskAttempts.length] || loginAttempts[i];
    const tpl = eventTemplates[i % eventTemplates.length];
    const sev =
      attempt.riskScore >= 85 ? 'critical' : attempt.riskScore >= 70 ? 'high' : attempt.riskScore >= 40 ? 'medium' : 'low';
    const createdAt = new Date(now - Math.floor(rng() * 21 * dayMs));

    securityEvents.push({
      id: uuidv4(),
      userId: attempt.userId,
      loginAttemptId: attempt.id,
      eventType: tpl.type,
      category: tpl.category,
      severity: sev,
      riskScore: attempt.riskScore,
      title: `${tpl.title} (${attempt.username})`,
      description: `[SIMULATED] Security rule flagged ${attempt.username} from ${attempt.location} (${attempt.ipAddress}) with risk score ${attempt.riskScore}/100.`,
      ipAddress: attempt.ipAddress,
      location: attempt.location,
      metadata: {
        browser: attempt.browser,
        os: attempt.os,
        deviceType: attempt.deviceType,
        riskFactors: attempt.riskFactors,
        simulated: true,
      },
      isSimulated: true,
      createdAt,
      updatedAt: createdAt,
    });
  }
  await SecurityEvent.bulkCreate(securityEvents);

  // 5. Create 20 security alerts
  const alertStatuses = ['New', 'New', 'New', 'Investigating', 'Investigating', 'Resolved', 'False Positive'];
  const analystId = usersToCreate[1].id;
  const adminId = usersToCreate[0].id;
  const securityAlerts = [];

  for (let i = 0; i < 20; i += 1) {
    const ev = securityEvents[i];
    const status = alertStatuses[i % alertStatuses.length];
    const detectedAt = new Date(now - Math.floor(rng() * 14 * dayMs));
    const isResolved = status === 'Resolved' || status === 'False Positive';

    securityAlerts.push({
      id: uuidv4(),
      alertCode: `CS-ALT-${String(1001 + i)}`,
      userId: ev.userId,
      securityEventId: ev.id,
      assignedTo: status !== 'New' ? (i % 2 === 0 ? analystId : adminId) : null,
      title: ev.title,
      description: ev.description,
      category: ev.category,
      severity: ev.severity,
      riskScore: ev.riskScore,
      status,
      source: i % 3 === 0 ? 'ai_isolation_forest' : 'rule_engine',
      resolutionSummary: isResolved
        ? status === 'Resolved'
          ? 'Verified with user; active sessions revoked and password reset completed.'
          : 'Confirmed expected remote travel / QA activity.'
        : null,
      isSimulated: true,
      detectedAt,
      resolvedAt: isResolved ? new Date(detectedAt.getTime() + 4 * 60 * 60 * 1000) : null,
      createdAt: detectedAt,
      updatedAt: detectedAt,
    });
  }
  await SecurityAlert.bulkCreate(securityAlerts);

  // 6. Seed investigation notes for non-new alerts
  const notes = [];
  securityAlerts
    .filter((a) => a.status !== 'New')
    .forEach((alert, idx) => {
      notes.push({
        id: uuidv4(),
        alertId: alert.id,
        authorId: idx % 2 === 0 ? analystId : adminId,
        content: `[SIMULATED] Reviewed authentication timeline and correlated IP ${securityEvents[idx].ipAddress}. Escalated verification checks.`,
        noteType: 'investigation',
        createdAt: new Date(alert.detectedAt.getTime() + 30 * 60 * 1000),
      });
    });
  await InvestigationNote.bulkCreate(notes);

  // 7. Seed 40 AI anomaly predictions for dashboard trend visualizations
  const predictions = [];
  for (let i = 0; i < 40; i += 1) {
    const attempt = loginAttempts[(i * 11) % loginAttempts.length];
    const isAnomaly = i % 4 === 0 || attempt.riskScore >= 68;
    const normScore = isAnomaly ? 68 + Math.floor(rng() * 30) : 8 + Math.floor(rng() * 42);
    const createdAt = new Date(now - Math.floor(rng() * 14 * dayMs));

    predictions.push({
      id: uuidv4(),
      userId: attempt.userId,
      loginAttemptId: attempt.id,
      modelName: 'IsolationForest-v1',
      isAnomaly,
      anomalyScore: Number((isAnomaly ? -0.18 + rng() * 0.12 : 0.04 + rng() * 0.16).toFixed(4)),
      normalizedRiskScore: normScore,
      riskClassification: normScore >= 70 ? 'high' : normScore >= 30 ? 'medium' : 'low',
      features: {
        login_frequency_24h: isAnomaly ? 18 + Math.floor(rng() * 20) : 2 + Math.floor(rng() * 5),
        failed_login_frequency_1h: isAnomaly ? 4 + Math.floor(rng() * 8) : Math.floor(rng() * 2),
        hour_of_day: isAnomaly ? 2.5 : 13.5,
        is_new_device: isAnomaly ? 1 : 0,
        location_change_km: isAnomaly ? 2400 : 18,
      },
      explanations: isAnomaly
        ? [
            {
              feature: 'failed_login_frequency_1h',
              reason: 'Elevated failed login frequency relative to synthetic baseline.',
              contribution: 'high',
            },
            {
              feature: 'location_change_km',
              reason: 'Large approximate location shift between consecutive sign-ins.',
              contribution: 'medium',
            },
          ]
        : [],
      modelNote: 'Synthetic-data baseline model; scores are advisory only.',
      isSimulated: true,
      createdAt,
      updatedAt: createdAt,
    });
  }
  await AnomalyPrediction.bulkCreate(predictions);

  // 8. Seed initial audit logs & notifications
  const auditLogs = [
    {
      id: uuidv4(),
      actorId: adminId,
      actorUsername: 'admin.cybershield',
      actorRole: 'super_admin',
      action: 'SYSTEM_INITIALIZED',
      resourceType: 'system',
      resourceId: 'cybershield-core',
      ipAddress: '127.0.0.1',
      status: 'success',
      details: { message: 'Simulated demo telemetry loaded for CyberShield evaluation.' },
      createdAt: new Date(now - 2 * dayMs),
    },
    {
      id: uuidv4(),
      actorId: analystId,
      actorUsername: 'analyst.soc',
      actorRole: 'security_analyst',
      action: 'ALERT_STATUS_UPDATED',
      resourceType: 'security_alert',
      resourceId: securityAlerts[3].id,
      ipAddress: '103.21.88.14',
      status: 'success',
      details: { alertCode: securityAlerts[3].alertCode, newStatus: securityAlerts[3].status },
      createdAt: new Date(now - 10 * 60 * 60 * 1000),
    },
  ];
  await AuditLog.bulkCreate(auditLogs);

  const notifications = [
    {
      id: uuidv4(),
      userId: null,
      targetRole: 'security_analyst',
      title: 'High-Risk Login Detected (Simulated)',
      message: `${securityAlerts[0].alertCode}: ${securityAlerts[0].title}`,
      type: 'alert',
      severity: securityAlerts[0].severity,
      relatedAlertId: securityAlerts[0].id,
      isRead: false,
    },
    {
      id: uuidv4(),
      userId: null,
      targetRole: 'super_admin',
      title: 'New Critical Anomaly Flagged',
      message: 'Isolation Forest baseline identified unusual off-hours login velocity.',
      type: 'anomaly',
      severity: 'high',
      relatedAlertId: securityAlerts[1].id,
      isRead: false,
    },
    {
      id: uuidv4(),
      userId: usersToCreate[2].id,
      targetRole: null,
      title: 'Account Security Reminder',
      message: 'Review your active sessions regularly and sign out of unused devices.',
      type: 'security',
      severity: 'low',
      isRead: false,
    },
  ];
  await Notification.bulkCreate(notifications);

  return {
    skipped: false,
    users: usersToCreate.length,
    sessions: sessions.length,
    loginAttempts: loginAttempts.length,
    securityEvents: securityEvents.length,
    securityAlerts: securityAlerts.length,
    anomalyPredictions: predictions.length,
  };
}

module.exports = { ensureRolesAndSettings, seedDemoData };
