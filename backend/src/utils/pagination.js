const parsePagination = (query, defaultLimit = 20, maxLimit = 100) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

const formatPaginatedResponse = (rows, count, page, limit) => ({
  data: rows,
  pagination: {
    total: count,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(count / limit)),
    hasNext: page * limit < count,
    hasPrev: page > 1,
  },
});

module.exports = { parsePagination, formatPaginatedResponse };
