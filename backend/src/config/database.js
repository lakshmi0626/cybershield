const { Sequelize } = require('sequelize');
const env = require('./env');

const dialect = env.db.dialect;
const isSqlite = dialect === 'sqlite';

const sequelize = isSqlite
  ? new Sequelize({
      dialect: 'sqlite',
      storage: env.db.storage,
      logging: env.db.logging ? console.log : false,
      define: {
        underscored: true,
        timestamps: true,
      },
    })
  : new Sequelize(env.db.name, env.db.user, env.db.password, {
      host: env.db.host,
      port: env.db.port,
      dialect: 'postgres',
      logging: env.db.logging ? console.log : false,
      pool: {
        max: 15,
        min: 2,
        acquire: 30000,
        idle: 10000,
      },
      define: {
        underscored: true,
        timestamps: true,
      },
    });

module.exports = { sequelize, isSqlite };
