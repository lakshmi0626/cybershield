const { validationResult } = require('express-validator');
const { AppError } = require('../utils/errors');

const validateRequest = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(
      new AppError(
        'Request validation failed.',
        400,
        'VALIDATION_ERROR',
        errors.array().map((e) => ({ field: e.path || e.param, message: e.msg }))
      )
    );
  }
  return next();
};

module.exports = { validateRequest };
