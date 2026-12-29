const env = require('../config/env');
const { AppError } = require('../utils/errors');

const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
};

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details || null;

  if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Invalid input data.';
    details = err.errors.map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'A record with the provided unique value already exists.';
    details = err.errors.map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid or expired authentication token.';
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error('[CyberShield Error]', err);
  }

  const payload = {
    error: {
      code,
      message: statusCode >= 500 && env.isProd ? 'Internal server error.' : message,
    },
  };

  if (details) payload.error.details = details;
  if (!env.isProd && !env.isTest && statusCode >= 500) {
    payload.error.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};

module.exports = { notFoundHandler, errorHandler };
