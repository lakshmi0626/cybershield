import React, { useEffect, useState } from 'react';
import { ShieldCheck, MonitorSmartphone, Save } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, Button, StatusBadge, RiskBar, LoadingState } from '../components/common/ui';
import { authApi, usersApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../api/client';
import { ROLE_LABELS, formatDateTime } from '../utils/formatters';

export default function UserProfilePage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await authApi.me();
        setProfile(res.data);
        setFullName(res.data.user.fullName || '');
        setDepartment(res.data.user.department || '');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await usersApi.update(user.id, { fullName, department });
      await refreshProfile();
      toast('Profile updated successfully.', 'success');
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="My Security Profile">
        <LoadingState />
      </AppShell>
    );
  }

  const u = profile?.user || user;

  return (
    <AppShell title="My Security Profile" subtitle="Account security posture, recent devices, and login history">
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="space-y-5">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300 font-bold text-lg">
                {(u?.fullName || 'U').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h2 className="text-base font-bold text-white">{u?.fullName}</h2>
                <p className="text-xs text-emerald-400">{ROLE_LABELS[u?.roleName] || u?.roleName}</p>
              </div>
            </div>
            <div className="space-y-2.5 pt-2 border-t border-borderSubtle text-xs">
              <div className="flex justify-between"><span className="text-slate-400">Username</span><span className="font-mono text-white">{u?.username}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Email</span><span className="text-white">{u?.email}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Account Status</span><StatusBadge value={u?.status} /></div>
              <div className="flex justify-between items-center"><span className="text-slate-400">Risk Score</span><RiskBar score={u?.riskScore || 0} /></div>
              <div className="flex justify-between"><span className="text-slate-400">Active Sessions</span><span className="font-mono text-emerald-400">{profile?.activeSessions || 0}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Last Login IP</span><span className="font-mono text-slate-300">{u?.lastLoginIp || '—'}</span></div>
            </div>
          </Card>

          <Card title="Edit Profile Details" className="p-5">
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="cs-input w-full px-3 py-2 text-sm" required />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Department</label>
                <input value={department} onChange={(e) => setDepartment(e.target.value)} className="cs-input w-full px-3 py-2 text-sm" />
              </div>
              <Button type="submit" size="sm" loading={saving} className="w-full">
                <Save className="w-3.5 h-3.5" /> Save Profile
              </Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <Card title="Security Posture Summary" className="p-5 grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-charcoal border border-borderSubtle flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-white">Protected Account</p>
                <p className="text-xs text-slate-400 mt-1">All logins are checked by CyberShield risk rules and lockout protections.</p>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-charcoal border border-borderSubtle flex items-start gap-3">
              <MonitorSmartphone className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-white">Known Devices</p>
                <p className="text-xs text-slate-400 mt-1">
                  {(u?.knownDevices || []).length} recognized device profile(s) registered on this account.
                </p>
              </div>
            </div>
          </Card>

          <Card title="Recent Personal Login Activity">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-charcoal/60 text-slate-400 border-b border-borderSubtle">
                  <tr>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Device</th>
                    <th className="px-4 py-3 font-medium">Location / IP</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderSubtle">
                  {(profile?.recentLogins || []).map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 font-mono text-slate-300">{formatDateTime(l.createdAt)}</td>
                      <td className="px-4 py-3 text-slate-300">{l.browser} / {l.os}</td>
                      <td className="px-4 py-3 text-slate-400">{l.location} ({l.ipAddress})</td>
                      <td className="px-4 py-3"><StatusBadge value={l.status} /></td>
                      <td className="px-4 py-3"><RiskBar score={l.riskScore} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
