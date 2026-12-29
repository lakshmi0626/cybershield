jest.mock('express-rate-limit', () => jest.fn((options) => options));

jest.mock('../src/config/env', () => ({
  isTest: false,
  security: {
    rateLimitWindowMs: 60000,
    rateLimitMax: 120,
    authRateLimitMax: 8,
  },
}));

describe('rate limiter configuration contract', () => {
  const rateLimit = require('express-rate-limit');
  const { apiLimiter, authLimiter } = require('../src/middleware/rateLimiters');

  test('configures the API limiter with environment window and request limit', () => {
    expect(apiLimiter).toEqual(expect.objectContaining({
      windowMs: 60000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
    }));
    expect(apiLimiter.message.error.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(apiLimiter.skip()).toBe(false);
  });

  test('configures a stricter authentication limiter with a distinct response', () => {
    expect(authLimiter).toEqual(expect.objectContaining({
      windowMs: 15 * 60 * 1000,
      max: 8,
      standardHeaders: true,
      legacyHeaders: false,
    }));
    expect(authLimiter.message.error.code).toBe('AUTH_RATE_LIMIT_EXCEEDED');
    expect(authLimiter.skip()).toBe(false);
  });

  test('creates exactly the API and authentication limiter instances', () => {
    expect(rateLimit).toHaveBeenCalledTimes(2);
  });
});
