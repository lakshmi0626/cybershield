const request = require('supertest');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const app = require('../src/app');
const { Role, User } = require('../src/models');

async function createAndLogin(roleName, username, email) {
  const role = await Role.findOne({ where: { name: roleName } });
  const password = 'RolePassword@123';
  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({
    id: uuidv4(),
    username,
    email,
    passwordHash,
    fullName: username,
    roleId: role.id,
    status: 'active',
  });
  const res = await request(app).post('/api/auth/login').send({ identifier: email, password });
  return res.body.token;
}

describe('Role-Based Access Control (RBAC)', () => {
  let adminToken;
  let analystToken;
  let userToken;

  beforeAll(async () => {
    adminToken = await createAndLogin('super_admin', 'rbac.admin', 'rbac.admin@test.local');
    analystToken = await createAndLogin('security_analyst', 'rbac.analyst', 'rbac.analyst@test.local');
    userToken = await createAndLogin('registered_user', 'rbac.user', 'rbac.user@test.local');
  });

  it('blocks unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/dashboard/overview');
    expect(res.status).toBe(401);
  });

  it('prevents registered users from accessing admin dashboard, alerts, users, and audit logs', async () => {
    const endpoints = [
      '/api/dashboard/overview',
      '/api/alerts',
      '/api/users',
      '/api/audit-logs',
      '/api/settings',
      '/api/ai/predictions',
    ];
    for (const url of endpoints) {
      const res = await request(app).get(url).set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(403);
    }
  });

  it('allows security analyst to view dashboard and alerts but blocks audit logs and settings', async () => {
    const dash = await request(app).get('/api/dashboard/overview').set('Authorization', `Bearer ${analystToken}`);
    expect(dash.status).toBe(200);

    const alerts = await request(app).get('/api/alerts').set('Authorization', `Bearer ${analystToken}`);
    expect(alerts.status).toBe(200);

    const audit = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${analystToken}`);
    expect(audit.status).toBe(403);

    const settings = await request(app).get('/api/settings').set('Authorization', `Bearer ${analystToken}`);
    expect(settings.status).toBe(403);
  });

  it('allows super admin full access to audit logs and system settings', async () => {
    const audit = await request(app).get('/api/audit-logs').set('Authorization', `Bearer ${adminToken}`);
    expect(audit.status).toBe(200);

    const settings = await request(app).get('/api/settings').set('Authorization', `Bearer ${adminToken}`);
    expect(settings.status).toBe(200);
    expect(Array.isArray(settings.body)).toBe(true);
  });
});
