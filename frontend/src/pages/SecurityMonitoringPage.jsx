import React, { useEffect, useState } from 'react';
import { Radio, ShieldAlert } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, StatusBadge, RiskBar, LoadingState, EmptyState, Pagination, SearchInput } from '../components/common/ui';
import { eventsApi } from '../api/endpoints';
import { useSocket } from '../context/SocketContext';
import { formatDateTime } from '../utils/formatters';

export default function SecurityMonitoringPage() {
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [severity, setSeverity] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const { connected, lastEvent } = useSocket();

  const load = async () => {
    setLoading(true);
    try {
      const res = await eventsApi.list({ page, limit: 15, severity: severity || undefined, search: search || undefined });
      setEvents(res.data.data || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, severity, search]);

  useEffect(() => {
    if (lastEvent?.type === 'security_event:new' && page === 1 && !severity && !search) {
      setEvents((prev) => [lastEvent.data, ...prev.slice(0, 14)]);
    }
  }, [lastEvent, page, severity, search]);

  return (
    <AppShell title="Security Monitoring" subtitle="Real-time stream of suspicious authentication and detection events">
      <div className="space-y-5">
        <div className="cs-card px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm">
            <Radio className={`w-4 h-4 ${connected ? 'text-emerald-400' : 'text-slate-500'}`} />
            <span className="text-slate-200 font-medium">
              {connected ? 'Live Socket.IO event feed connected' : 'Polling mode (reconnecting stream...)'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search events, IP, location..." className="w-60" />
            <select
              value={severity}
              onChange={(e) => { setPage(1); setSeverity(e.target.value); }}
              className="cs-input px-3 py-2 text-xs"
            >
              <option value="">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <Card>
          {loading ? (
            <LoadingState />
          ) : events.length === 0 ? (
            <EmptyState title="No security events matched" description="No events match your selected filters." />
          ) : (
            <div className="divide-y divide-borderSubtle">
              {events.map((ev) => (
                <div key={ev.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
                      <StatusBadge value={ev.severity} />
                      <span className="text-xs font-mono text-slate-400">{ev.category}</span>
                      {ev.isSimulated && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                          SIMULATED
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-white">{ev.title}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{ev.description}</p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {ev.ipAddress} • {ev.location || 'Unknown'} • {formatDateTime(ev.createdAt)}
                    </p>
                  </div>
                  <div className="shrink-0 w-32">
                    <div className="text-[10px] text-slate-500 uppercase mb-1">Risk Score</div>
                    <RiskBar score={ev.riskScore} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </Card>
      </div>
    </AppShell>
  );
}
