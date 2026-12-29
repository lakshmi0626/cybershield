import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SocketProvider } from './context/SocketContext';
import { LoadingState } from './components/common/ui';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import SecurityMonitoringPage from './pages/SecurityMonitoringPage';
import LoginActivityPage from './pages/LoginActivityPage';
import ThreatDetectionPage from './pages/ThreatDetectionPage';
import SecurityAlertsPage from './pages/SecurityAlertsPage';
import IncidentInvestigationPage from './pages/IncidentInvestigationPage';
import UserManagementPage from './pages/UserManagementPage';
import SessionManagementPage from './pages/SessionManagementPage';
import AuditLogsPage from './pages/AuditLogsPage';
import ReportsAnalyticsPage from './pages/ReportsAnalyticsPage';
import UserProfilePage from './pages/UserProfilePage';
import SystemSettingsPage from './pages/SystemSettingsPage';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, role, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-obsidian flex items-center justify-center">
        <LoadingState label="Verifying secure session..." />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={role === 'registered_user' ? '/profile' : '/dashboard'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* SOC Admin & Analyst Routes */}
              <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['super_admin', 'security_analyst']}><AdminDashboardPage /></ProtectedRoute>} />
              <Route path="/monitoring" element={<ProtectedRoute allowedRoles={['super_admin', 'security_analyst']}><SecurityMonitoringPage /></ProtectedRoute>} />
              <Route path="/threats" element={<ProtectedRoute allowedRoles={['super_admin', 'security_analyst']}><ThreatDetectionPage /></ProtectedRoute>} />
              <Route path="/alerts" element={<ProtectedRoute allowedRoles={['super_admin', 'security_analyst']}><SecurityAlertsPage /></ProtectedRoute>} />
              <Route path="/alerts/:id" element={<ProtectedRoute allowedRoles={['super_admin', 'security_analyst']}><IncidentInvestigationPage /></ProtectedRoute>} />
              <Route path="/users" element={<ProtectedRoute allowedRoles={['super_admin', 'security_analyst']}><UserManagementPage /></ProtectedRoute>} />
              <Route path="/reports" element={<ProtectedRoute allowedRoles={['super_admin', 'security_analyst']}><ReportsAnalyticsPage /></ProtectedRoute>} />

              {/* Super Admin Only Routes */}
              <Route path="/audit-logs" element={<ProtectedRoute allowedRoles={['super_admin']}><AuditLogsPage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute allowedRoles={['super_admin']}><SystemSettingsPage /></ProtectedRoute>} />

              {/* All Authenticated Roles */}
              <Route path="/logins" element={<ProtectedRoute><LoginActivityPage /></ProtectedRoute>} />
              <Route path="/sessions" element={<ProtectedRoute><SessionManagementPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><UserProfilePage /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
