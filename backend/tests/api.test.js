const request = require('supertest');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const app = require('../src/app');
const { Role, User, SecurityAlert } = require('../src/models');

describe('Core REST APIs (Dashboard, Alerts, AI, Reports)', () => {
  let adminToken;
  let sampleAlertId;

  beforeAll(async () => {
    const role = await Role.findOne({ where: { name: 'super_admin' } });
    const passwordHash = await bcrypt.hash('ApiAdmin@123', 10);
    await User.create({
      id: uuidv4(),
      username: 'api.admin',
      email: 'api.admin@test.local',
      passwordHash,
      fullName: 'API Admin',
      roleId: role.id,
      status: 'active',
    });

    const login = await request(app).post('/api/auth/login').send({
      identifier: 'api.admin@test.local',
      password: 'ApiAdmin@123',
    });
    adminToken = login.body.token;

    const alert = await SecurityAlert.create({
      id: uuidv4(),
      alertCode: 'CS-TEST-001',
      title: 'Test High-Risk Login',
      description: 'Multiple failed logins followed by success from new device.',
      category: 'High-risk login',
      severity: 'high',
      riskScore: 84,
      status: 'New',
      source: 'rule_engine',
      isSimulated: true,
    });
    sampleAlertId = alert.id;
  });

  it('returns dashboard overview, login trends, and threat distribution', async () => {
    const overview = await request(app).get('/api/dashboard/overview').set('Authorization', `Bearer ${adminToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.kpis.totalUsers).toBeGreaterThan(0);

    const trends = await request(app).get('/api/dashboard/login-trends?days=7').set('Authorization', `Bearer ${adminToken}`);
    expect(trends.status).toBe(200);
    expect(trends.body.series.length).toBe(7);

    const dist = await request(app).get('/api/dashboard/threat-distribution').set('Authorization', `Bearer ${adminToken}`);
    expect(dist.status).toBe(200);
    expect(dist.body.bySeverity).toBeDefined();
  });

  it('updates alert status and appends investigation note', async () => {
    const statusRes = await request(app)
      .patch(`/api/alerts/${sampleAlertId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Investigating' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.status).toBe('Investigating');

    const noteRes = await request(app)
      .post(`/api/alerts/${sampleAlertId}/notes`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ content: 'Contacted account owner to verify recent sign-in.' });
    expect(noteRes.status).toBe(201);
    expect(noteRes.body.content).toContain('Contacted account owner');
  });

  it('runs AI anomaly detection (with graceful fallback when AI microservice is offline)', async () => {
    const res = await request(app)
      .post('/api/ai/detect-anomaly')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        login_frequency_24h: 30,
        failed_login_frequency_1h: 8,
        hour_of_day: 2.5,
        is_new_device: 1,
        location_change_km: 4200,
        is_new_location: 1,
      });
    expect(res.status).toBe(200);
    expect(res.body.prediction.isAnomaly).toBe(true);
    expect(res.body.prediction.normalizedRiskScore).toBeGreaterThanOrEqual(70);
  });

  it('exports CSV and PDF security reports', async () => {
    const csvRes = await request(app)
      .get('/api/reports/security-incidents/export?format=csv')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('CS-TEST-001');

    const pdfRes = await request(app)
      .get('/api/reports/monthly-summary/export?format=pdf')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
  });
});
