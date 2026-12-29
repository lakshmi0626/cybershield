import React, { useEffect, useState } from 'react';
import { MonitorSmartphone, ShieldOff } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, Button, StatusBadge, LoadingState, EmptyState, Pagination, ConfirmDialog } from '../components/common/ui';
import { sessionsApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export default function SessionManagementPage() {
  const { toast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filter, setFilter] = useState('true');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [revokeTarget, setRevokeTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await sessionsApi.list({ page, limit: 15, isActive: filter || undefined });
      setSessions(res.data.data || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filter]);

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await sessionsApi.revoke(revokeTarget.id);
      toast('Session revoked immediately.', 'success');
      setRevokeTarget(null);
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    }
  };

  return (
    <AppShell title="Active Sessions" subtitle="Inspect and revoke authenticated JWT sessions">
      <div className="space-y-4">
        <div className="cs-card p-4 flex items-center justify-between">
          <span className="text-xs text-slate-400">Revoking a session immediately invalidates its bearer token.</span>
          <select value={filter} onChange={(e) => { setPage(1); setFilter(e.target.value); }} className="cs-input px-3 py-2 text-xs">
            <option value="true">Active Only</option>
            <option value="false">Revoked / Inactive</option>
            <option value="">All Sessions</option>
          </select>
        </div>

        <Card>
          {loading ? (
            <LoadingState />
          ) : sessions.length === 0 ? (
            <EmptyState title="No sessions found" />
          ) : (
            <div className="divide-y divide-borderSubtle">
              {sessions.map((s) => (
                <div key={s.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02]">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-surfaceAlt border border-borderSubtle flex items-center justify-center shrink-0">
                      <MonitorSmartphone className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-white">{s.browser} on {s.os}</span>
                        <StatusBadge value={s.isActive ? 'active' : 'suspended'} />
                        {s.isCurrent && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            CURRENT
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {s.user?.username} • {s.location || 'Unknown'} • <span className="font-mono">{s.ipAddress}</span>
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        Last active: {formatDateTime(s.lastActivityAt)}
                      </p>
                    </div>
                  </div>
                  {s.isActive && (
                    <Button variant="secondary" size="sm" onClick={() => setRevokeTarget(s)}>
                      <ShieldOff className="w-3.5 h-3.5 text-rose-400" /> Revoke
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Revoke Active Session"
        message={`Terminate the session for ${revokeTarget?.user?.username || 'this user'} (${revokeTarget?.browser} on ${revokeTarget?.os})?`}
        confirmLabel="Revoke Session"
        danger
        onCancel={() => setRevokeTarget(null)}
        onConfirm={handleRevoke}
      />
    </AppShell>
  );
}
