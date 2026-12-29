import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { Card, StatusBadge, RiskBar, LoadingState, EmptyState, Pagination, SearchInput, ErrorState } from '../components/common/ui';
import { loginsApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { formatDateTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

export default function LoginActivityPage() {
  const { isPrivileged } = useAuth();
  const [params] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState(params.get('search') || '');
  const [status, setStatus] = useState('');
  const [riskLevel, setRiskLevel] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await loginsApi.list({
        page,
        limit: 20,
        search: search || undefined,
        status: status || undefined,
        riskLevel: riskLevel || undefined,
      });
      setRows(res.data.data || []);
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
  }, [page, search, status, riskLevel]);

  return (
    <AppShell
      title={isPrivileged ? 'Login Activity' : 'My Login History'}
      subtitle="Tracked authentication attempts with device, location, and risk scoring"
    >
      <div className="space-y-4">
        <div className="cs-card p-4 flex flex-wrap items-center gap-3">
          <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Username, IP, location, browser..." className="flex-1 min-w-[220px]" />
          <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="cs-input px-3 py-2 text-xs">
            <option value="">All Statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="suspicious">Suspicious</option>
            <option value="locked">Locked</option>
          </select>
          <select value={riskLevel} onChange={(e) => { setPage(1); setRiskLevel(e.target.value); }} className="cs-input px-3 py-2 text-xs">
            <option value="">All Risk Levels</option>
            <option value="low">Low (0–29)</option>
            <option value="medium">Medium (30–69)</option>
            <option value="high">High (70–100)</option>
          </select>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <Card>
            {loading ? (
              <LoadingState />
            ) : rows.length === 0 ? (
              <EmptyState title="No login records found" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-charcoal/60 text-slate-400 border-b border-borderSubtle">
                    <tr>
                      <th className="px-4 py-3 font-medium">Timestamp</th>
                      <th className="px-4 py-3 font-medium">Account</th>
                      <th className="px-4 py-3 font-medium">Device / Browser</th>
                      <th className="px-4 py-3 font-medium">IP / Location</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Risk Score</th>
                      <th className="px-4 py-3 font-medium">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderSubtle">
                    {rows.map((r) => (
                      <tr key={r.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                        <td className="px-4 py-3 font-medium text-white">{r.username}</td>
                        <td className="px-4 py-3 text-slate-400">
                          <div>{r.browser} on {r.os}</div>
                          <div className="text-[11px] text-slate-500">{r.deviceType}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-400">
                          <div>{r.location || 'Unknown'}</div>
                          <div className="font-mono text-[11px] text-slate-500">{r.ipAddress}</div>
                        </td>
                        <td className="px-4 py-3"><StatusBadge value={r.status} /></td>
                        <td className="px-4 py-3"><RiskBar score={r.riskScore} /></td>
                        <td className="px-4 py-3">
                          {r.isSimulated ? (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">SIM</span>
                          ) : (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">LIVE</span>
                          )}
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
