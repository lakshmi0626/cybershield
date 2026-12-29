const { evaluateLoginRisk, classifyRiskLevel } = require('../src/services/detectionEngine');
const { Role, User } = require('../src/models');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

describe('Rule-Based Detection Engine', () => {
  it('classifies risk scores into exact Low / Medium / High bands', () => {
    expect(classifyRiskLevel(0)).toBe('low');
    expect(classifyRiskLevel(29)).toBe('low');
    expect(classifyRiskLevel(30)).toBe('medium');
    expect(classifyRiskLevel(69)).toBe('medium');
    expect(classifyRiskLevel(70)).toBe('high');
    expect(classifyRiskLevel(100)).toBe('high');
  });

  it('flags new device, unusual location, and off-hours attempts with explainable factors', async () => {
    const role = await Role.findOne({ where: { name: 'registered_user' } });
    const user = await User.create({
      id: uuidv4(),
      username: 'detect.user',
      email: 'detect.user@test.local',
      passwordHash: await bcrypt.hash('Test@1234', 10),
      fullName: 'Detect User',
      roleId: role.id,
      knownDevices: ['chrome-windows-desktop'],
      knownLocations: ['Bengaluru, IN'],
    });

    const evaluation = await evaluateLoginRisk({
      user,
      username: user.username,
      ipAddress: '198.51.100.45',
      locationInfo: { location: 'New York, US', countryCode: 'US', lat: 40.71, lon: -74.0 },
      deviceInfo: { browser: 'Firefox', os: 'Linux', deviceType: 'Desktop', deviceFingerprint: 'new-fp' },
      isPasswordValid: true,
      now: new Date('2026-12-29T02:15:00'),
      runAiCheck: false,
    });

    expect(evaluation.isNewDevice).toBe(true);
    expect(evaluation.isNewLocation).toBe(true);
    expect(evaluation.riskScore).toBeGreaterThanOrEqual(55);
    expect(evaluation.riskFactors.map((f) => f.rule)).toEqual(
      expect.arrayContaining(['new_device', 'unusual_location', 'unusual_time'])
    );
  });
});
