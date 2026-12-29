jest.mock('../src/config/env', () => ({ isTest: false, isProd: true }));
const { errorHandler, notFoundHandler } = require('../src/middleware/errorHandler');
describe('central error handler mappings', () => {
  const response = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });
  test('maps ORM validation errors to safe field details', () => {
    const res = response();
    errorHandler({ name: 'SequelizeValidationError', errors: [{ path: 'email', message: 'Invalid' }] }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input data.', details: [{ field: 'email', message: 'Invalid' }] } });
  });
  test('maps unique constraints to conflict without exposing SQL details', () => {
    const res = response();
    errorHandler({ name: 'SequelizeUniqueConstraintError', errors: [{ path: 'email', message: 'duplicate' }] }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json.mock.calls[0][0].error).toMatchObject({ code: 'CONFLICT', message: 'A record with the provided unique value already exists.' });
  });
  test.each(['JsonWebTokenError', 'TokenExpiredError'])('normalizes %s to unauthorized', (name) => {
    const res = response();
    errorHandler({ name, message: 'raw token detail' }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json.mock.calls[0][0].error).toMatchObject({ code: 'INVALID_TOKEN', message: 'Invalid or expired authentication token.' });
  });
  test('redacts unexpected production server messages', () => {
    const res = response();
    errorHandler(new Error('database password leaked'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json.mock.calls[0][0].error.message).toBe('Internal server error.');
  });
  test('creates a structured not-found error', () => {
    const next = jest.fn();
    notFoundHandler({ method: 'GET', originalUrl: '/missing' }, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
  });
});
