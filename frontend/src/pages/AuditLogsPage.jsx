import React, { useEffect, useState } from 'react';
import AppShell from '../components/layout/AppShell';
import { Card, StatusBadge, LoadingState, EmptyState, Pagination, SearchInput } from '../components/common/ui';
import { auditApi } from '../api/endpoints';
import { formatDateTime } from '../utils/formatters';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await auditApi.list({ page, limit: 20, search: search || undefined });
        setLogs(res.data.data || []);
        setPagination(res.data.pagination);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, search]);

  return (
    <AppShell title="Audit Logs" subtitle="Immutable record of privileged actions, authentication changes, and exports">
      <div className="space-y-4">
        <div className="cs-card p-4">
          <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search actor, action, resource, IP..." className="max-w-md" />
        </div>
        <Card>
          {loading ? (
            <LoadingState />
          ) : logs.length === 0 ? (
            <EmptyState title="No audit logs matched" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-charcoal/60 text-slate-400 border-b border-borderSubtle">
                  <tr>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Actor</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Resource</th>
                    <th className="px-4 py-3 font-medium">IP</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderSubtle">
                  {logs.map((l) => (
                    <tr key={l.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="text-white font-medium">{l.actorUsername}</div>
                        <div className="text-[11px] text-slate-500">{l.actorRole}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-emerald-400">{l.action}</td>
                      <td className="px-4 py-3 text-slate-300">{l.resourceType}</td>
                      <td className="px-4 py-3 font-mono text-slate-400">{l.ipAddress || '—'}</td>
                      <td className="px-4 py-3"><StatusBadge value={l.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </Card>
      </div>
    </AppShell>
  );
}
