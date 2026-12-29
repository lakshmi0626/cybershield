require('dotenv').config();

const common = {
  dialect: process.env.DB_DIALECT || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USER || 'cybershield_user',
  password: process.env.DB_PASSWORD || 'cybershield_local_dev_pw',
  database: process.env.DB_NAME || 'cybershield',
  logging: process.env.DB_LOGGING === 'true' ? console.log : false,
  define: {
    underscored: true,
    timestamps: true,
  },
};

module.exports = {
  development: common,
  production: {
    ...common,
    pool: {
      max: 15,
      min: 2,
      acquire: 30000,
      idle: 10000,
    },
  },
  test: {
    dialect: 'sqlite',
    storage: process.env.DB_STORAGE || ':memory:',
    logging: false,
    define: {
      underscored: true,
      timestamps: true,
    },
  },
};
