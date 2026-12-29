const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const InvestigationNote = sequelize.define(
  'InvestigationNote',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    alertId: { type: DataTypes.UUID, allowNull: false, field: 'alert_id' },
    authorId: { type: DataTypes.UUID, allowNull: true, field: 'author_id' },
    content: { type: DataTypes.TEXT, allowNull: false },
    noteType: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'investigation',
      field: 'note_type',
    },
  },
  { tableName: 'investigation_notes' }
);

module.exports = InvestigationNote;
