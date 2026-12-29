import React from 'react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { authApi } from '../api/endpoints';

vi.mock('../api/endpoints', () => ({
  authApi: { me: vi.fn(), login: vi.fn(), logout: vi.fn() },
}));

function AuthHarness() {
  const auth = useAuth();
  return <div>
    <span data-testid="authenticated">{String(auth.isAuthenticated)}</span>
    <span data-testid="role">{auth.role || 'none'}</span>
    <button onClick={() => auth.login({ identifier: 'analyst', password: 'test' })}>Login</button>
    <button onClick={() => auth.logout()}>Logout</button>
  </div>;
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  authApi.me.mockResolvedValue({ data: { user: { id: 'u1', role: { name: 'security_analyst' } } } });
});
afterEach(cleanup);

describe('Authentication context lifecycle', () => {
  it('stores the returned token and user after successful login', async () => {
    authApi.login.mockResolvedValue({ data: { token: 'jwt-test', user: { id: 'u1', roleName: 'security_analyst' } } });
    render(<AuthProvider><AuthHarness /></AuthProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    await waitFor(() => expect(localStorage.getItem('cybershield_token')).toBe('jwt-test'));
    expect(JSON.parse(localStorage.getItem('cybershield_user')).id).toBe('u1');
  });

  it('clears local authentication data after logout', async () => {
    localStorage.setItem('cybershield_token', 'jwt-test');
    localStorage.setItem('cybershield_user', JSON.stringify({ id: 'u1' }));
    authApi.logout.mockResolvedValue({});
    render(<AuthProvider><AuthHarness /></AuthProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    await waitFor(() => expect(localStorage.getItem('cybershield_token')).toBeNull());
    expect(localStorage.getItem('cybershield_user')).toBeNull();
  });
});
