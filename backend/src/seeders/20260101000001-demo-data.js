'use strict';

const { seedDemoData } = require('../utils/seedRunner');

module.exports = {
  async up() {
    await seedDemoData();
  },

  async down(queryInterface) {
    const tables = [
      'notifications',
      'audit_logs',
      'investigation_notes',
      'anomaly_predictions',
      'security_alerts',
      'security_events',
      'login_attempts',
      'user_sessions',
      'password_reset_tokens',
      'users',
      'system_settings',
      'roles',
    ];
    for (const table of tables) {
      await queryInterface.bulkDelete(table, null, {});
    }
  },
};
