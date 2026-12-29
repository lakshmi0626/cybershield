import apiClient from './client';

export const authApi = {
  register: (data) => apiClient.post('/auth/register', data),
  login: (data) => apiClient.post('/auth/login', data),
  logout: () => apiClient.post('/auth/logout'),
  forgotPassword: (email) => apiClient.post('/auth/forgot-password', { email }),
  resetPassword: (data) => apiClient.post('/auth/reset-password', data),
  me: () => apiClient.get('/auth/me'),
};

export const dashboardApi = {
  overview: () => apiClient.get('/dashboard/overview'),
  loginTrends: (days = 14) => apiClient.get('/dashboard/login-trends', { params: { days } }),
  threatDistribution: () => apiClient.get('/dashboard/threat-distribution'),
};

export const loginsApi = {
  list: (params) => apiClient.get('/logins', { params }),
  get: (id) => apiClient.get(`/logins/${id}`),
};

export const eventsApi = {
  list: (params) => apiClient.get('/security-events', { params }),
};

export const sessionsApi = {
  list: (params) => apiClient.get('/sessions', { params }),
  revoke: (id) => apiClient.delete(`/sessions/${id}`),
};

export const alertsApi = {
  list: (params) => apiClient.get('/alerts', { params }),
  get: (id) => apiClient.get(`/alerts/${id}`),
  updateStatus: (id, data) => apiClient.patch(`/alerts/${id}/status`, data),
  addNote: (id, data) => apiClient.post(`/alerts/${id}/notes`, data),
};

export const usersApi = {
  list: (params) => apiClient.get('/users', { params }),
  get: (id) => apiClient.get(`/users/${id}`),
  update: (id, data) => apiClient.patch(`/users/${id}`, data),
  remove: (id) => apiClient.delete(`/users/${id}`),
  roles: () => apiClient.get('/users/roles'),
};

export const aiApi = {
  status: () => apiClient.get('/ai/status'),
  predictions: (params) => apiClient.get('/ai/predictions', { params }),
  detect: (data) => apiClient.post('/ai/detect-anomaly', data),
};

export const auditApi = {
  list: (params) => apiClient.get('/audit-logs', { params }),
};

export const notificationsApi = {
  list: () => apiClient.get('/notifications'),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`),
  markAllRead: () => apiClient.patch('/notifications/read-all'),
};

export const settingsApi = {
  list: () => apiClient.get('/settings'),
  update: (key, value, description) => apiClient.put(`/settings/${key}`, { value, description }),
};

export const reportsApi = {
  export: (type, format = 'csv') =>
    apiClient.get(`/reports/${type}/export`, { params: { format }, responseType: 'blob' }),
};
