'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const isPostgres = queryInterface.sequelize.getDialect() === 'postgres';
    const jsonType = isPostgres ? Sequelize.JSONB : Sequelize.JSON;

    await queryInterface.createTable('user_sessions', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      token_jti: { type: Sequelize.STRING(128), allowNull: false, unique: true },
      ip_address: { type: Sequelize.STRING(64), allowNull: true },
      user_agent: { type: Sequelize.STRING(512), allowNull: true },
      browser: { type: Sequelize.STRING(100), allowNull: true },
      os: { type: Sequelize.STRING(100), allowNull: true },
      device_type: { type: Sequelize.STRING(40), allowNull: true },
      device_fingerprint: { type: Sequelize.STRING(128), allowNull: true },
      location: { type: Sequelize.STRING(160), allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      last_activity_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      revoked_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('login_attempts', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      username: { type: Sequelize.STRING(160), allowNull: false },
      ip_address: { type: Sequelize.STRING(64), allowNull: false },
      user_agent: { type: Sequelize.STRING(512), allowNull: true },
      browser: { type: Sequelize.STRING(100), allowNull: true },
      os: { type: Sequelize.STRING(100), allowNull: true },
      device_type: { type: Sequelize.STRING(40), allowNull: true },
      device_fingerprint: { type: Sequelize.STRING(128), allowNull: true },
      location: { type: Sequelize.STRING(160), allowNull: true },
      country_code: { type: Sequelize.STRING(8), allowNull: true },
      status: { type: Sequelize.STRING(20), allowNull: false },
      failure_reason: { type: Sequelize.STRING(255), allowNull: true },
      risk_score: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      risk_level: { type: Sequelize.STRING(16), allowNull: false, defaultValue: 'low' },
      risk_factors: { type: jsonType, allowNull: false, defaultValue: [] },
      session_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'user_sessions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      is_simulated: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('user_sessions', ['user_id', 'is_active'], { name: 'idx_sessions_user_active' });
    await queryInterface.addIndex('login_attempts', ['user_id', 'created_at'], { name: 'idx_logins_user_created' });
    await queryInterface.addIndex('login_attempts', ['status', 'created_at'], { name: 'idx_logins_status_created' });
    await queryInterface.addIndex('login_attempts', ['ip_address'], { name: 'idx_logins_ip' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('login_attempts');
    await queryInterface.dropTable('user_sessions');
  },
};
