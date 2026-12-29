'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const isPostgres = queryInterface.sequelize.getDialect() === 'postgres';
    const jsonType = isPostgres ? Sequelize.JSONB : Sequelize.JSON;

    await queryInterface.createTable('security_events', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      login_attempt_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'login_attempts', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      event_type: { type: Sequelize.STRING(80), allowNull: false },
      category: { type: Sequelize.STRING(80), allowNull: false },
      severity: { type: Sequelize.STRING(16), allowNull: false },
      risk_score: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      title: { type: Sequelize.STRING(200), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      ip_address: { type: Sequelize.STRING(64), allowNull: true },
      location: { type: Sequelize.STRING(160), allowNull: true },
      metadata: { type: jsonType, allowNull: false, defaultValue: {} },
      is_simulated: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('security_alerts', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      alert_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      security_event_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'security_events', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      assigned_to: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      title: { type: Sequelize.STRING(200), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      category: { type: Sequelize.STRING(80), allowNull: false },
      severity: { type: Sequelize.STRING(16), allowNull: false },
      risk_score: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      status: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'New' },
      source: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'rule_engine' },
      resolution_summary: { type: Sequelize.TEXT, allowNull: true },
      is_simulated: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      detected_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      resolved_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('anomaly_predictions', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      login_attempt_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'login_attempts', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      model_name: { type: Sequelize.STRING(80), allowNull: false, defaultValue: 'IsolationForest-v1' },
      is_anomaly: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      anomaly_score: { type: Sequelize.DOUBLE, allowNull: false },
      normalized_risk_score: { type: Sequelize.INTEGER, allowNull: false },
      risk_classification: { type: Sequelize.STRING(16), allowNull: false },
      features: { type: jsonType, allowNull: false, defaultValue: {} },
      explanations: { type: jsonType, allowNull: false, defaultValue: [] },
      model_note: {
        type: Sequelize.STRING(255),
        allowNull: false,
        defaultValue: 'Synthetic-data baseline model; advisory only.',
      },
      is_simulated: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.createTable('investigation_notes', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      alert_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'security_alerts', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      author_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      content: { type: Sequelize.TEXT, allowNull: false },
      note_type: { type: Sequelize.STRING(30), allowNull: false, defaultValue: 'investigation' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('security_events', ['severity', 'created_at'], { name: 'idx_events_sev_created' });
    await queryInterface.addIndex('security_alerts', ['status', 'severity'], { name: 'idx_alerts_status_sev' });
    await queryInterface.addIndex('security_alerts', ['detected_at'], { name: 'idx_alerts_detected_at' });
    await queryInterface.addIndex('anomaly_predictions', ['created_at'], { name: 'idx_predictions_created' });
    await queryInterface.addIndex('investigation_notes', ['alert_id', 'created_at'], { name: 'idx_notes_alert' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('investigation_notes');
    await queryInterface.dropTable('anomaly_predictions');
    await queryInterface.dropTable('security_alerts');
    await queryInterface.dropTable('security_events');
  },
};
