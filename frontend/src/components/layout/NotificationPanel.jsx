import React, { useEffect, useState } from 'react';
import { Bell, X, CheckCheck, ShieldAlert } from 'lucide-react';
import { notificationsApi } from '../../api/endpoints';
import { formatRelative } from '../../utils/formatters';
import { useSocket } from '../../context/SocketContext';
import { StatusBadge } from '../common/ui';

export default function NotificationPanel({ open, onClose, onUnreadChange }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const { lastEvent } = useSocket();

  const load = async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.list();
      setItems(res.data.data || []);
      if (onUnreadChange) onUnreadChange(res.data.unreadCount || 0);
    } catch {
      // handled silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lastEvent?.type === 'notification:new' ? lastEvent.ts : 0]);

  const handleMarkAll = async () => {
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      if (onUnreadChange) onUnreadChange(0);
    } catch {
      // ignore
    }
  };

  const handleMarkOne = async (id) => {
    try {
      await notificationsApi.markRead(id);
      setItems((prev) => {
        const next = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
        if (onUnreadChange) onUnreadChange(next.filter((n) => !n.isRead).length);
        return next;
      });
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-black/50 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-md h-full bg-charcoal border-l border-borderSubtle flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-borderSubtle">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">Security Notifications</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleMarkAll}
              className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark all read
            </button>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-borderSubtle">
          {loading && items.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center text-slate-400 space-y-2">
              <ShieldAlert className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-sm">You're all caught up.</p>
            </div>
          ) : (
            items.map((n) => (
              <button
                key={n.id}
                onClick={() => !n.isRead && handleMarkOne(n.id)}
                className={`w-full text-left px-5 py-4 transition-colors hover:bg-surface ${
                  n.isRead ? 'opacity-65' : 'bg-emerald-500/[0.03]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="text-sm font-medium text-white flex items-center gap-2">
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />}
                    {n.title}
                  </span>
                  <StatusBadge value={n.severity} />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{n.message}</p>
                <p className="text-[11px] text-slate-500 mt-1.5 font-mono">{formatRelative(n.createdAt)}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
