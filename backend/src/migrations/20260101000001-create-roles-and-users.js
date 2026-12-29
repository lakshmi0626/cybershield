'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const isPostgres = queryInterface.sequelize.getDialect() === 'postgres';
    const jsonType = isPostgres ? Sequelize.JSONB : Sequelize.JSON;

    await queryInterface.createTable('roles', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      name: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      description: { type: Sequelize.STRING(255), allowNull: false },
      permissions: { type: jsonType, allowNull: false, defaultValue: [] },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('users', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      username: { type: Sequelize.STRING(60), allowNull: false, unique: true },
      email: { type: Sequelize.STRING(160), allowNull: false, unique: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: false },
      full_name: { type: Sequelize.STRING(120), allowNull: false },
      department: { type: Sequelize.STRING(100), allowNull: false, defaultValue: 'General' },
      role_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'roles', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      status: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'active' },
      failed_login_attempts: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      lockout_until: { type: Sequelize.DATE, allowNull: true },
      last_login_at: { type: Sequelize.DATE, allowNull: true },
      last_login_ip: { type: Sequelize.STRING(64), allowNull: true },
      known_devices: { type: jsonType, allowNull: false, defaultValue: [] },
      known_locations: { type: jsonType, allowNull: false, defaultValue: [] },
      risk_score: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      is_simulated: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('users', ['role_id'], { name: 'idx_users_role_id' });
    await queryInterface.addIndex('users', ['status'], { name: 'idx_users_status' });
    await queryInterface.addIndex('users', ['risk_score'], { name: 'idx_users_risk_score' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
    await queryInterface.dropTable('roles');
  },
};
