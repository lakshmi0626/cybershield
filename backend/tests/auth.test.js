const request = require('supertest');
const app = require('../src/app');
const { User } = require('../src/models');

describe('Authentication Module', () => {
  const userPayload = {
    username: 'test.alice',
    email: 'alice@cybershield.test',
    password: 'StrongPassword@123',
    fullName: 'Alice Tester',
    department: 'Engineering',
  };

  it('registers a new user and never stores plaintext passwords', async () => {
    const res = await request(app).post('/api/auth/register').send(userPayload);
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(userPayload.email);
    expect(res.body.user.passwordHash).toBeUndefined();

    const stored = await User.scope('withPassword').findOne({ where: { email: userPayload.email } });
    expect(stored.passwordHash).not.toBe(userPayload.password);
    expect(stored.passwordHash.startsWith('$2')).toBe(true);
  });

  it('logs in, accesses /me, and invalidates session on logout', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      identifier: userPayload.email,
      password: userPayload.password,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();

    const token = loginRes.body.token;
    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.username).toBe(userPayload.username);

    const logoutRes = await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);
  });

  it('locks account after repeated failed login attempts', async () => {
    const lockUser = {
      username: 'lock.target',
      email: 'lock@cybershield.test',
      password: 'CorrectPassword@123',
      fullName: 'Lock Target',
    };
    await request(app).post('/api/auth/register').send(lockUser);

    for (let i = 0; i < 4; i += 1) {
      const failRes = await request(app).post('/api/auth/login').send({
        identifier: lockUser.username,
        password: 'WrongPassword!',
      });
      expect(failRes.status).toBe(401);
    }

    const fifthRes = await request(app).post('/api/auth/login').send({
      identifier: lockUser.username,
      password: 'WrongPassword!',
    });
    expect(fifthRes.status).toBe(423);
    expect(fifthRes.body.error.code).toBe('ACCOUNT_LOCKED');
  });

  it('completes forgot-password and reset-password flow', async () => {
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: userPayload.email });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.resetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: forgotRes.body.resetToken,
      newPassword: 'BrandNewPassword@456',
    });
    expect(resetRes.status).toBe(200);

    const newLogin = await request(app).post('/api/auth/login').send({
      identifier: userPayload.email,
      password: 'BrandNewPassword@456',
    });
    expect(newLogin.status).toBe(200);
  });
});
