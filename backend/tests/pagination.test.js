const { parsePagination, formatPaginatedResponse } = require('../src/utils/pagination');

describe('Pagination utilities', () => {
  test('uses defaults when page and limit are missing or invalid', () => {
    expect(parsePagination({}, 20)).toEqual({ page: 1, limit: 20, offset: 0 });
    expect(parsePagination({ page: '-2', limit: 'abc' }, 15)).toEqual({ page: 1, limit: 15, offset: 0 });
  });

  test('clamps page and limit to supported bounds', () => {
    expect(parsePagination({ page: '3', limit: '500' }, 20, 100)).toEqual({
      page: 3, limit: 100, offset: 200,
    });
    expect(parsePagination({ page: '1', limit: '0' }, 20, 100).limit).toBe(20);
  });

  test('formats pagination metadata for empty and populated results', () => {
    expect(formatPaginatedResponse([], 0, 1, 20).pagination).toEqual({
      total: 0, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false,
    });
    expect(formatPaginatedResponse([1, 2], 45, 2, 20).pagination).toEqual({
      total: 45, page: 2, limit: 20, totalPages: 3, hasNext: true, hasPrev: true,
    });
  });
});
