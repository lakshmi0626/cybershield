import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, StatusBadge, RiskBar, LoadingState, EmptyState, Pagination, SearchInput, ErrorState } from '../components/common/ui';
import { alertsApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useSocket } from '../context/SocketContext';
import { ALERT_STATUSES, SEVERITIES, formatDateTime } from '../utils/formatters';

export default function SecurityAlertsPage() {
  const [params] = useSearchParams();
  const [alerts, setAlerts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState(params.get('search') || '');
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [sortBy, setSortBy] = useState('detectedAt');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { lastEvent } = useSocket();

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await alertsApi.list({
        page,
        limit: 15,
        search: search || undefined,
        status: status || undefined,
        severity: severity || undefined,
        sortBy,
        sortOrder: 'DESC',
      });
      setAlerts(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, status, severity, sortBy]);

  useEffect(() => {
    if (lastEvent && ['alert:new', 'alert:updated'].includes(lastEvent.type)) {
      load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastEvent]);

  return (
    <AppShell title="Security Alerts" subtitle="Filter, prioritize, and triage detected authentication threats">
      <div className="space-y-4">
        <div className="cs-card p-4 flex flex-wrap items-center gap-3">
          <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Alert code, title, category..." className="flex-1 min-w-[220px]" />
          <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="cs-input px-3 py-2 text-xs">
            <option value="">All Statuses</option>
            {ALERT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={severity} onChange={(e) => { setPage(1); setSeverity(e.target.value); }} className="cs-input px-3 py-2 text-xs capitalize">
            <option value="">All Severities</option>
            {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="cs-input px-3 py-2 text-xs">
            <option value="detectedAt">Sort: Latest Detected</option>
            <option value="riskScore">Sort: Highest Risk</option>
            <option value="severity">Sort: Severity</option>
          </select>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <Card>
            {loading ? (
              <LoadingState />
            ) : alerts.length === 0 ? (
              <EmptyState title="No security alerts found" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-charcoal/60 text-slate-400 border-b border-borderSubtle">
                    <tr>
                      <th className="px-4 py-3 font-medium">Alert ID</th>
                      <th className="px-4 py-3 font-medium">Title / Category</th>
                      <th className="px-4 py-3 font-medium">Related User</th>
                      <th className="px-4 py-3 font-medium">Severity</th>
                      <th className="px-4 py-3 font-medium">Risk</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Detected</th>
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderSubtle">
                    {alerts.map((a) => (
                      <tr key={a.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-mono text-emerald-400 whitespace-nowrap">{a.alertCode}</td>
                        <td className="px-4 py-3 max-w-xs">
                          <div className="font-medium text-white truncate">{a.title}</div>
                          <div className="text-[11px] text-slate-500">{a.category}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-300">{a.user?.username || '—'}</td>
                        <td className="px-4 py-3"><StatusBadge value={a.severity} /></td>
                        <td className="px-4 py-3"><RiskBar score={a.riskScore} /></td>
                        <td className="px-4 py-3"><StatusBadge value={a.status} /></td>
                        <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">{formatDateTime(a.detectedAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/alerts/${a.id}`}
                            className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium"
                          >
                            Investigate <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination pagination={pagination} onPageChange={setPage} />
          </Card>
        )}
      </div>
    </AppShell>
  );
}
