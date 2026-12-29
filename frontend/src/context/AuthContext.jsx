import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cybershield_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('cybershield_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('cybershield_token')));

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('cybershield_token')) {
      setLoading(false);
      return null;
    }
    try {
      const res = await authApi.me();
      setUser(res.data.user);
      localStorage.setItem('cybershield_user', JSON.stringify(res.data.user));
      return res.data.user;
    } catch {
      localStorage.removeItem('cybershield_token');
      localStorage.removeItem('cybershield_user');
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const { token: newToken, user: loggedUser } = res.data;
    localStorage.setItem('cybershield_token', newToken);
    localStorage.setItem('cybershield_user', JSON.stringify(loggedUser));
    setToken(newToken);
    setUser(loggedUser);
    return res.data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore if already revoked
    } finally {
      localStorage.removeItem('cybershield_token');
      localStorage.removeItem('cybershield_user');
      setToken(null);
      setUser(null);
    }
  };

  const role = user?.roleName || user?.role?.name || null;
  const isAdmin = role === 'super_admin';
  const isAnalyst = role === 'security_analyst';
  const isPrivileged = isAdmin || isAnalyst;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin,
        isAnalyst,
        isPrivileged,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
