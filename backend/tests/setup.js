process.env.NODE_ENV = 'test';
process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = ':memory:';
process.env.JWT_SECRET = 'test-secret-key-for-cybershield-jest-suite';
process.env.SEED_DEMO_DATA = 'false';

const { sequelize } = require('../src/models');
const { ensureRolesAndSettings } = require('../src/utils/seedRunner');

beforeAll(async () => {
  await sequelize.sync({ force: true });
  await ensureRolesAndSettings();
});

afterAll(async () => {
  await sequelize.close();
});
