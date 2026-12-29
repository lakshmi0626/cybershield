const { AppError } = require('../src/utils/errors');

describe('AppError', () => {
  test('preserves the public error contract and operational marker', () => {
    const error = new AppError('Invalid request.', 400, 'VALIDATION_ERROR', [{ field: 'email' }]);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('Invalid request.');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details).toEqual([{ field: 'email' }]);
    expect(error.isOperational).toBe(true);
  });

  test('uses safe internal-error defaults when optional arguments are omitted', () => {
    const error = new AppError('Unexpected failure.');
    expect(error.statusCode).toBe(500);
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(error.details).toBeNull();
  });
});
