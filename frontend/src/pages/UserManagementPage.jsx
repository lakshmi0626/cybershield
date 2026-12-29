import React, { useEffect, useState } from 'react';
import { Unlock, Ban, Trash2 } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, StatusBadge, RiskBar, LoadingState, EmptyState, Pagination, SearchInput, ConfirmDialog } from '../components/common/ui';
import { usersApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ROLE_LABELS, formatRelative } from '../utils/formatters';

export default function UserManagementPage() {
  const { isAdmin, user: currentUser } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await usersApi.list({
        page,
        limit: 15,
        search: search || undefined,
        status: statusFilter || undefined,
      });
      setUsers(res.data.data || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, statusFilter]);

  const handleUpdate = async (id, payload, msg) => {
    try {
      await usersApi.update(id, payload);
      toast(msg, 'success');
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await usersApi.remove(deleteTarget.id);
      toast(`Deleted user ${deleteTarget.username}.`, 'success');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    }
  };

  return (
    <AppShell title="User Management" subtitle="Registered accounts, role assignments, and lockout controls">
      <div className="space-y-4">
        <div className="cs-card p-4 flex flex-wrap items-center gap-3">
          <SearchInput value={search} onChange={(v) => { setPage(1); setSearch(v); }} placeholder="Search name, username, email, dept..." className="flex-1 min-w-[220px]" />
          <select value={statusFilter} onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }} className="cs-input px-3 py-2 text-xs">
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="locked">Locked</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <Card>
          {loading ? (
            <LoadingState />
          ) : users.length === 0 ? (
            <EmptyState title="No users found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-charcoal/60 text-slate-400 border-b border-borderSubtle">
                  <tr>
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Risk</th>
                    <th className="px-4 py-3 font-medium">Last Login</th>
                    {isAdmin && <th className="px-4 py-3 font-medium text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderSubtle">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <div className="font-medium text-white">{u.fullName}</div>
                        <div className="text-[11px] text-slate-400">{u.username} • {u.email}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{u.department}</td>
                      <td className="px-4 py-3">
                        {isAdmin && u.id !== currentUser?.id ? (
                          <select
                            value={u.role?.name || 'registered_user'}
                            onChange={(e) => handleUpdate(u.id, { roleName: e.target.value }, 'Role updated.')}
                            className="cs-input px-2 py-1 text-[11px]"
                          >
                            {Object.entries(ROLE_LABELS).map(([val, lbl]) => (
                              <option key={val} value={val}>{lbl}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-emerald-300">{ROLE_LABELS[u.role?.name] || u.role?.name}</span>
                        )}
                      </td>
                      <td className="px-4 py-3"><StatusBadge value={u.status} /></td>
                      <td className="px-4 py-3"><RiskBar score={u.riskScore} /></td>
                      <td className="px-4 py-3 font-mono text-slate-400">{formatRelative(u.lastLoginAt)}</td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            {u.status !== 'active' && (
                              <button
                                onClick={() => handleUpdate(u.id, { unlockAccount: true }, 'Account unlocked.')}
                                className="p-1.5 rounded hover:bg-emerald-500/15 text-emerald-400"
                                title="Unlock / Activate"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {u.status === 'active' && u.id !== currentUser?.id && (
                              <button
                                onClick={() => handleUpdate(u.id, { status: 'suspended' }, 'Account suspended.')}
                                className="p-1.5 rounded hover:bg-amber-500/15 text-amber-400"
                                title="Suspend"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {u.id !== currentUser?.id && (
                              <button
                                onClick={() => setDeleteTarget(u)}
                                className="p-1.5 rounded hover:bg-rose-500/15 text-rose-400"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete User Account"
        message={`Permanently delete ${deleteTarget?.username}? Associated sessions will be terminated.`}
        confirmLabel="Delete Account"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AppShell>
  );
}
