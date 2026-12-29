jest.mock('express-validator', () => ({ validationResult: jest.fn() }));
const { validationResult } = require('express-validator');
const { validateRequest } = require('../src/middleware/validate');
describe('validateRequest middleware', () => {
  test('continues when express-validator reports no errors', () => {
    validationResult.mockReturnValue({ isEmpty: () => true });
    const next = jest.fn();
    validateRequest({}, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
  test('returns structured field errors when validation fails', () => {
    validationResult.mockReturnValue({ isEmpty: () => false, array: () => [
      { path: 'email', msg: 'Must be a valid email' }, { param: 'password', msg: 'Too short' },
    ] });
    const next = jest.fn();
    validateRequest({}, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: 400, code: 'VALIDATION_ERROR', message: 'Request validation failed.',
      details: [{ field: 'email', message: 'Must be a valid email' }, { field: 'password', message: 'Too short' }],
    }));
  });
});