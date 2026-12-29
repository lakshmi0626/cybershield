import { describe, expect, it, vi, beforeEach } from 'vitest';
import apiClient from '../api/client';
import {
  authApi, dashboardApi, alertsApi, sessionsApi, aiApi, reportsApi,
} from '../api/endpoints';

vi.mock('../api/client', () => ({
  default: {
    get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(), put: vi.fn(),
  },
}));

describe('API endpoint contracts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sends login credentials to the authentication endpoint', () => {
    authApi.login({ identifier: 'analyst', password: 'example' });
    expect(apiClient.post).toHaveBeenCalledWith('/auth/login', { identifier: 'analyst', password: 'example' });
  });

  it('passes dashboard trend range as a query parameter', () => {
    dashboardApi.loginTrends(30);
    expect(apiClient.get).toHaveBeenCalledWith('/dashboard/login-trends', { params: { days: 30 } });
  });

  it('sends alert status changes using the alert-specific route', () => {
    alertsApi.updateStatus('alert-7', { status: 'Investigating' });
    expect(apiClient.patch).toHaveBeenCalledWith('/alerts/alert-7/status', { status: 'Investigating' });
  });

  it('revokes an individual session using DELETE', () => {
    sessionsApi.revoke('session-2');
    expect(apiClient.delete).toHaveBeenCalledWith('/sessions/session-2');
  });

  it('requests AI anomaly detection with the supplied feature payload', () => {
    const payload = { failed_login_frequency_1h: 4 };
    aiApi.detect(payload);
    expect(apiClient.post).toHaveBeenCalledWith('/ai/detect-anomaly', payload);
  });

  it('downloads reports as blobs and passes the selected format', () => {
    reportsApi.export('security-incidents', 'pdf');
    expect(apiClient.get).toHaveBeenCalledWith('/reports/security-incidents/export', {
      params: { format: 'pdf' }, responseType: 'blob',
    });
  });
});
