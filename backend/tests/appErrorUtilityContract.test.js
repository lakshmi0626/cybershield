const { AppError } = require('../src/utils/errors');

describe('AppError contract', () => {
  test('retains status, code and structured details', () => {
    const details = [{ field: 'email', message: 'Invalid format' }];
    const error = new AppError('Validation failed', 422, 'VALIDATION_ERROR', details);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      message: 'Validation failed', statusCode: 422, code: 'VALIDATION_ERROR',
      details, isOperational: true,
    });
  });
  test('provides safe defaults for unexpected failures', () => {
    expect(new AppError('Unexpected')).toMatchObject({
      statusCode: 500, code: 'INTERNAL_ERROR', details: null, isOperational: true,
    });
  });
});