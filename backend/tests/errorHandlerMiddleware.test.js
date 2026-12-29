jest.mock('../src/config/env', () => ({ isTest: true, isProd: false }));
const { notFoundHandler, errorHandler } = require('../src/middleware/errorHandler');
describe('API error middleware', () => {
  test('creates a structured 404 for unknown routes', () => {
    const next = jest.fn();
    notFoundHandler({ method: 'GET', originalUrl: '/missing' }, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      statusCode: 404, code: 'NOT_FOUND', message: 'Route not found: GET /missing',
    }));
  });
  test('maps validation errors into safe field details', () => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    errorHandler({ name: 'SequelizeValidationError', errors: [{ path: 'email', message: 'invalid' }] }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input data.', details: [{ field: 'email', message: 'invalid' }] } });
  });
  test('maps unique constraint and JWT failures to conflict and unauthorized', () => {
    const response = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });
    const conflict = response();
    errorHandler({ name: 'SequelizeUniqueConstraintError', errors: [{ path: 'email', message: 'taken' }] }, {}, conflict, jest.fn());
    expect(conflict.status).toHaveBeenCalledWith(409);
    expect(conflict.json.mock.calls[0][0].error.code).toBe('CONFLICT');
    const auth = response();
    errorHandler({ name: 'TokenExpiredError', message: 'expired' }, {}, auth, jest.fn());
    expect(auth.status).toHaveBeenCalledWith(401);
    expect(auth.json.mock.calls[0][0].error.code).toBe('INVALID_TOKEN');
  });
});