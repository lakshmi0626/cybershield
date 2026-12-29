import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Activity,
  LogIn,
  BrainCircuit,
  AlertTriangle,
  Users,
  MonitorSmartphone,
  FileSearch,
  BarChart3,
  UserCircle,
  Settings,
  Bell,
  Menu,
  X,
  LogOut,
  Search,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { ROLE_LABELS } from '../../utils/formatters';
import NotificationPanel from './NotificationPanel';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard, roles: ['super_admin', 'security_analyst'] },
  { to: '/monitoring', label: 'Security Monitoring', icon: Activity, roles: ['super_admin', 'security_analyst'] },
  { to: '/logins', label: 'Login Activity', icon: LogIn, roles: ['super_admin', 'security_analyst', 'registered_user'] },
  { to: '/threats', label: 'Threat Detection', icon: BrainCircuit, roles: ['super_admin', 'security_analyst'] },
  { to: '/alerts', label: 'Security Alerts', icon: AlertTriangle, roles: ['super_admin', 'security_analyst'] },
  { to: '/users', label: 'User Management', icon: Users, roles: ['super_admin', 'security_analyst'] },
  { to: '/sessions', label: 'Active Sessions', icon: MonitorSmartphone, roles: ['super_admin', 'security_analyst', 'registered_user'] },
  { to: '/audit-logs', label: 'Audit Logs', icon: FileSearch, roles: ['super_admin'] },
  { to: '/reports', label: 'Reports & Analytics', icon: BarChart3, roles: ['super_admin', 'security_analyst'] },
  { to: '/settings', label: 'System Settings', icon: Settings, roles: ['super_admin'] },
  { to: '/profile', label: 'My Security Profile', icon: UserCircle, roles: ['super_admin', 'security_analyst', 'registered_user'] },
];

export default function AppShell({ children, title, subtitle }) {
  const { user, role, logout, isPrivileged } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quickSearch, setQuickSearch] = useState('');

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(role));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    navigate(isPrivileged ? `/alerts?search=${encodeURIComponent(q)}` : `/logins?search=${encodeURIComponent(q)}`);
    setQuickSearch('');
  };

  return (
    <div className="min-h-screen bg-obsidian text-slate-100 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-charcoal border-r border-borderSubtle flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-borderSubtle">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="leading-tight">
              <span className="text-sm font-bold text-white tracking-wide block">CyberShield</span>
              <span className="text-[10px] font-mono text-emerald-400/90 uppercase tracking-wider">SOC Platform</span>
            </div>
          </div>
          <button
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-borderSubtle">
          <div className="rounded-lg bg-surface p-3 mb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-xs font-bold uppercase">
                {(user?.fullName || user?.username || 'U').slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{user?.fullName || user?.username}</p>
                <p className="text-[11px] text-emerald-400 truncate">{ROLE_LABELS[role] || role}</p>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-rose-300 hover:bg-rose-500/10 border border-borderSubtle transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-charcoal/90 backdrop-blur border-b border-borderSubtle px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {title && <h1 className="text-base font-semibold text-white truncate">{title}</h1>}
              {subtitle && <p className="text-xs text-slate-400 truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleQuickSearch} className="hidden md:block relative w-64">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder={isPrivileged ? 'Search alerts, IPs...' : 'Search my logins...'}
                className="cs-input w-full pl-9 pr-3 py-1.5 text-xs placeholder:text-slate-500"
              />
            </form>

            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border ${
                connected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 bg-surface text-slate-400'
              }`}
              title={connected ? 'Real-time Socket.IO stream active' : 'Reconnecting live stream'}
            >
              {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {connected ? 'LIVE' : 'SYNC'}
            </div>

            <button
              onClick={() => setNotifOpen(true)}
              className="relative p-2 rounded-lg bg-surface border border-borderSubtle text-slate-300 hover:text-white hover:border-emerald-500/40 transition-colors"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      <NotificationPanel
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onUnreadChange={setUnreadCount}
      />
    </div>
  );
}
