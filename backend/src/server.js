const http = require('http');
const env = require('./config/env');
const app = require('./app');
const { sequelize } = require('./models');
const { initSocket } = require('./services/socketService');
const { ensureRolesAndSettings, seedDemoData } = require('./utils/seedRunner');

const server = http.createServer(app);
initSocket(server);

async function start() {
  try {
    await sequelize.authenticate();
    console.log(`[CyberShield] Database connected (${env.db.dialect}).`);

    if (env.db.dialect === 'sqlite' || process.env.DB_SYNC === 'true') {
      await sequelize.sync();
      console.log('[CyberShield] Database schema synced.');
    }

    await ensureRolesAndSettings();

    if (env.seed.enabled) {
      const seedResult = await seedDemoData();
      console.log('[CyberShield] Demo seed status:', JSON.stringify(seedResult));
    }

    server.listen(env.port, () => {
      console.log(`[CyberShield] Backend API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('[CyberShield] Startup failed:', err);
    process.exit(1);
  }
}

start();

process.on('SIGTERM', () => {
  server.close(() => {
    sequelize.close().finally(() => process.exit(0));
  });
});
