import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  MonitorSmartphone,
  AlertTriangle,
  RefreshCw,
  Server,
  Database,
  BrainCircuit,
  Radio,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, KpiCard, StatusBadge, RiskBar, LoadingState, ErrorState, Button } from '../components/common/ui';
import {
  LoginActivityChart,
  SuccessVsFailedChart,
  ThreatSeverityChart,
  DailyIncidentsChart,
  AnomalyTrendsChart,
} from '../components/charts/SecurityCharts';
import { dashboardApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useSocket } from '../context/SocketContext';
import { formatRelative } from '../utils/formatters';

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState([]);
  const [distribution, setDistribution] = useState(null);
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { lastEvent } = useSocket();

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [ovRes, trRes, distRes] = await Promise.all([
        dashboardApi.overview(),
        dashboardApi.loginTrends(days),
        dashboardApi.threatDistribution(),
      ]);
      setOverview(ovRes.data);
      setTrends(trRes.data.series || []);
      setDistribution(distRes.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard telemetry.'));
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Refresh KPIs on real-time events
  useEffect(() => {
    if (lastEvent && ['login:new', 'alert:new', 'alert:updated'].includes(lastEvent.type)) {
      loadAll();
    }
  }, [lastEvent, loadAll]);

  if (loading) {
    return (
      <AppShell title="Admin Dashboard" subtitle="Real-time security posture & authentication telemetry">
        <LoadingState label="Aggregating security metrics..." />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell title="Admin Dashboard" subtitle="Real-time security posture & authentication telemetry">
        <ErrorState message={error} onRetry={loadAll} />
      </AppShell>
    );
  }

  const k = overview?.kpis || {};
  const health = overview?.systemHealth || {};

  return (
    <AppShell
      title="Admin Dashboard"
      subtitle="Live authentication telemetry, threat posture, and anomaly indicators"
    >
      <div className="space-y-6">
        {/* Top Action Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-borderSubtle rounded-xl px-4 py-3">
          <p className="text-xs text-slate-400">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 mr-2" />
            All metrics queried live from PostgreSQL. Demo seed records are flagged <code className="text-emerald-300">simulated</code>.
          </p>
          <div className="flex items-center gap-2">
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="cs-input text-xs px-2.5 py-1.5"
            >
              <option value={7}>Last 7 Days</option>
              <option value={14}>Last 14 Days</option>
              <option value={30}>Last 30 Days</option>
            </select>
            <Button variant="secondary" size="sm" onClick={loadAll}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <KpiCard label="Registered Users" value={k.totalUsers} icon={Users} accent="sky" hint="Monitored accounts" />
          <KpiCard label="Successful Logins" value={k.successfulLogins} icon={CheckCircle2} accent="emerald" hint="Authenticated" />
          <KpiCard label="Failed Logins" value={k.failedLogins} icon={XCircle} accent="rose" hint="Includes locked" />
          <KpiCard label="Suspicious Activity" value={k.suspiciousActivities} icon={ShieldAlert} accent="amber" hint="Risk score ≥ 70" />
          <KpiCard label="Active Sessions" value={k.activeSessions} icon={MonitorSmartphone} accent="emerald" hint="Live JWT tokens" />
          <KpiCard label="Open Alerts" value={k.openAlerts} icon={AlertTriangle} accent="rose" hint={`${k.criticalAlerts || 0} critical`} />
        </div>

        {/* Primary Charts Row */}
        <div className="grid lg:grid-cols-3 gap-5">
          <Card title="Login Activity Over Time" subtitle={`Total vs suspicious authentications (${days}d)`} className="lg:col-span-2 p-5">
            <LoginActivityChart data={trends} />
          </Card>
          <Card title="Threat Severity Distribution" subtitle="Alerts grouped by severity" className="p-5">
            <ThreatSeverityChart data={distribution?.bySeverity || []} />
          </Card>
        </div>

        {/* Secondary Charts Row */}
        <div className="grid lg:grid-cols-3 gap-5">
          <Card title="Successful vs Failed Logins" subtitle="Daily outcome comparison" className="p-5">
            <SuccessVsFailedChart data={trends} />
          </Card>
          <Card title="Daily Security Incidents" subtitle="Rule & AI generated events" className="p-5">
            <DailyIncidentsChart data={trends} />
          </Card>
          <Card title="AI Anomaly Detection Trends" subtitle="Flagged anomalies & avg risk score" className="p-5">
            <AnomalyTrendsChart data={trends} />
          </Card>
        </div>

        {/* Tables Row */}
        <div className="grid xl:grid-cols-2 gap-5">
          <Card
            title="Recent Login Activities"
            subtitle="Latest tracked authentication attempts"
            action={
              <Link to="/logins" className="text-xs text-emerald-400 hover:text-emerald-300 font-medium">
                View all →
              </Link>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-400 border-b border-borderSubtle bg-charcoal/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Location / IP</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Risk</th>
                    <th className="px-4 py-3 font-medium">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderSubtle">
                  {(overview?.recentLogins || []).map((row) => (
                    <tr key={row.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-medium text-white">{row.username}</td>
                      <td className="px-4 py-3 text-slate-400">
                        <div>{row.location || 'Unknown'}</div>
                        <div className="font-mono text-[11px] text-slate-500">{row.ipAddress}</div>
                      </td>
                      <td className="px-4 py-3"><StatusBadge value={row.status} /></td>
                      <td className="px-4 py-3"><RiskBar score={row.riskScore} /></td>
                      <td className="px-4 py-3 font-mono text-slate-400">{formatRelative(row.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card
            title="Latest Security Alerts"
            subtitle="Active incidents requiring triage"
            action={
              <Link to="/alerts" className="text-xs text-emerald-400 hover:text-emerald-300 font-medium">
                Manage alerts →
              </Link>
            }
          >
            <div className="divide-y divide-borderSubtle">
              {(overview?.latestAlerts || []).map((alert) => (
                <Link
                  key={alert.id}
                  to={`/alerts/${alert.id}`}
                  className="flex items-start justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[11px] text-emerald-400">{alert.alertCode}</span>
                      <StatusBadge value={alert.severity} />
                      <StatusBadge value={alert.status} />
                    </div>
                    <p className="text-sm text-white font-medium truncate">{alert.title}</p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{alert.category}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-xs font-semibold text-white">{alert.riskScore}/100</span>
                    <div className="text-[11px] text-slate-500 mt-1">{formatRelative(alert.detectedAt)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* High-Risk Users & System Health & Timeline */}
        <div className="grid lg:grid-cols-3 gap-5">
          <Card title="High-Risk Users" subtitle="Accounts ordered by risk score">
            <div className="divide-y divide-borderSubtle">
              {(overview?.highRiskUsers || []).map((u) => (
                <div key={u.id} className="flex items-center justify-between px-5 py-3 gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{u.fullName}</p>
                    <p className="text-xs text-slate-400 truncate">{u.username} • {u.department}</p>
                  </div>
                  <RiskBar score={u.riskScore} />
                </div>
              ))}
            </div>
          </Card>

          <Card title="System Health" subtitle="Core platform service status" className="p-5 space-y-3">
            {[
              { label: 'REST API Server', icon: Server, status: health.api?.status, meta: `Uptime ${health.api?.uptimeSec || 0}s` },
              { label: 'PostgreSQL / ORM', icon: Database, status: health.database?.status, meta: 'Connected' },
              { label: 'Socket.IO Live Stream', icon: Radio, status: health.realtime?.status, meta: 'Authorized rooms' },
              {
                label: 'AI Isolation Forest',
                icon: BrainCircuit,
                status: health.aiService?.status,
                meta: health.aiService?.modelReady ? `${health.aiService.trainingSamples} samples` : 'Fallback active',
              },
            ].map((svc) => {
              const Icon = svc.icon;
              return (
                <div key={svc.label} className="flex items-center justify-between p-3 rounded-lg bg-charcoal border border-borderSubtle">
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-emerald-400" />
                    <div>
                      <p className="text-xs font-medium text-white">{svc.label}</p>
                      <p className="text-[11px] text-slate-500">{svc.meta}</p>
                    </div>
                  </div>
                  <StatusBadge value={svc.status || 'healthy'} />
                </div>
              );
            })}
          </Card>

          <Card title="Security Event Timeline" subtitle="Most recent rule & AI events">
            <div className="p-5 space-y-4 max-h-[300px] overflow-y-auto">
              {(overview?.recentEvents || []).map((ev) => (
                <div key={ev.id} className="relative pl-4 border-l border-borderSubtle">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 absolute -left-[4.5px] top-1.5" />
                  <div className="flex items-center gap-2">
                    <StatusBadge value={ev.severity} />
                    <span className="text-[11px] font-mono text-slate-500">{formatRelative(ev.createdAt)}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-200 mt-1">{ev.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{ev.location || ev.ipAddress}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
