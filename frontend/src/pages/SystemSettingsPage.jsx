import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, Button, LoadingState } from '../components/common/ui';
import { settingsApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function SystemSettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await settingsApi.list();
      const map = {};
      (res.data || []).forEach((s) => {
        map[s.settingKey] = s.settingValue;
      });
      setSettings(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateField = (group, field, val) => {
    setSettings((prev) => ({
      ...prev,
      [group]: { ...(prev[group] || {}), [field]: val },
    }));
  };

  const handleSave = async (key) => {
    setSavingKey(key);
    try {
      await settingsApi.update(key, settings[key]);
      toast(`Saved "${key}" configuration.`, 'success');
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setSavingKey('');
    }
  };

  if (loading) {
    return (
      <AppShell title="System Settings">
        <LoadingState />
      </AppShell>
    );
  }

  const lockout = settings.auth_lockout || {};
  const rules = settings.detection_rules || {};

  return (
    <AppShell title="System Settings" subtitle="Configure lockout thresholds and rule-based detection weights">
      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Authentication Lockout Policy" subtitle="Protect accounts against repeated failed logins" className="p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Max Failed Attempts</label>
              <input
                type="number"
                min={2}
                max={20}
                value={lockout.maxFailedAttempts ?? 5}
                onChange={(e) => updateField('auth_lockout', 'maxFailedAttempts', Number(e.target.value))}
                className="cs-input w-full px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Lockout Duration (minutes)</label>
              <input
                type="number"
                min={1}
                max={1440}
                value={lockout.lockoutDurationMinutes ?? 15}
                onChange={(e) => updateField('auth_lockout', 'lockoutDurationMinutes', Number(e.target.value))}
                className="cs-input w-full px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Session Timeout (hours)</label>
              <input
                type="number"
                min={1}
                max={72}
                value={lockout.sessionTimeoutHours ?? 8}
                onChange={(e) => updateField('auth_lockout', 'sessionTimeoutHours', Number(e.target.value))}
                className="cs-input w-full px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>
          <Button size="sm" loading={savingKey === 'auth_lockout'} onClick={() => handleSave('auth_lockout')}>
            <Save className="w-3.5 h-3.5" /> Save Lockout Policy
          </Button>
        </Card>

        <Card title="Suspicious Login Detection Rules" subtitle="Thresholds and risk weight contributions (0–100)" className="p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { key: 'failedAttemptsThreshold', label: 'Failed Attempts Trigger' },
              { key: 'rapidAttemptThreshold', label: 'Rapid Attempts Trigger' },
              { key: 'maxSimultaneousSessions', label: 'Max Concurrent Sessions' },
              { key: 'newDeviceWeight', label: 'New Device Weight' },
              { key: 'newLocationWeight', label: 'New Location Weight' },
              { key: 'multipleFailuresWeight', label: 'Multiple Failures Weight' },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-xs text-slate-400 mb-1">{f.label}</label>
                <input
                  type="number"
                  value={rules[f.key] ?? 0}
                  onChange={(e) => updateField('detection_rules', f.key, Number(e.target.value))}
                  className="cs-input w-full px-3 py-2 text-sm font-mono"
                />
              </div>
            ))}
          </div>
          <Button size="sm" loading={savingKey === 'detection_rules'} onClick={() => handleSave('detection_rules')}>
            <Save className="w-3.5 h-3.5" /> Save Detection Rules
          </Button>
        </Card>
      </div>
    </AppShell>
  );
}
