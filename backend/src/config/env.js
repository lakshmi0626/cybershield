require('dotenv').config();

const parseIntEnv = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: parseIntEnv(process.env.PORT, 5000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  db: {
    dialect: process.env.DB_DIALECT || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseIntEnv(process.env.DB_PORT, 5432),
    name: process.env.DB_NAME || 'cybershield',
    user: process.env.DB_USER || 'cybershield_user',
    password: process.env.DB_PASSWORD || 'cybershield_local_dev_pw',
    storage: process.env.DB_STORAGE || ':memory:',
    logging: process.env.DB_LOGGING === 'true',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'cybershield-dev-only-change-in-production-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    resetTokenExpiryMinutes: parseIntEnv(process.env.RESET_TOKEN_EXPIRY_MINUTES, 30),
  },

  security: {
    maxFailedAttempts: parseIntEnv(process.env.MAX_FAILED_ATTEMPTS, 5),
    lockoutDurationMinutes: parseIntEnv(process.env.LOCKOUT_DURATION_MINUTES, 15),
    rateLimitWindowMs: parseIntEnv(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    rateLimitMax: parseIntEnv(process.env.RATE_LIMIT_MAX_REQUESTS, 400),
    authRateLimitMax: parseIntEnv(process.env.AUTH_RATE_LIMIT_MAX, 40),
  },

  ai: {
    serviceUrl: process.env.AI_SERVICE_URL || 'http://localhost:8000',
    timeoutMs: parseIntEnv(process.env.AI_SERVICE_TIMEOUT_MS, 4500),
  },

  seed: {
    enabled: process.env.SEED_DEMO_DATA === 'true',
    adminPassword: process.env.DEMO_ADMIN_PASSWORD || 'Admin@Cyber123',
    analystPassword: process.env.DEMO_ANALYST_PASSWORD || 'Analyst@Cyber123',
    userPassword: process.env.DEMO_USER_PASSWORD || 'User@Cyber123',
  },
};

module.exports = env;
