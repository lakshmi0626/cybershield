import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquarePlus, Save } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, Button, StatusBadge, RiskBar, LoadingState, ErrorState } from '../components/common/ui';
import { alertsApi, usersApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { ALERT_STATUSES, formatDateTime } from '../utils/formatters';

export default function IncidentInvestigationPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const [alert, setAlert] = useState(null);
  const [analysts, setAnalysts] = useState([]);
  const [status, setStatus] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingNote, setAddingNote] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [alertRes, usersRes] = await Promise.all([
        alertsApi.get(id),
        usersApi.list({ limit: 50 }),
      ]);
      const data = alertRes.data;
      setAlert(data);
      setStatus(data.status);
      setAssignedTo(data.assignedTo || '');
      setResolutionSummary(data.resolutionSummary || '');

      const staff = (usersRes.data.data || []).filter((u) =>
        ['super_admin', 'security_analyst'].includes(u.role?.name)
      );
      setAnalysts(staff);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load alert investigation details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await alertsApi.updateStatus(id, {
        status,
        assignedTo: assignedTo || null,
        resolutionSummary: resolutionSummary || null,
      });
      toast('Incident status updated.', 'success');
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    setAddingNote(true);
    try {
      await alertsApi.addNote(id, { content: noteContent.trim(), noteType: 'investigation' });
      setNoteContent('');
      toast('Investigation note recorded.', 'success');
      load();
    } catch (err) {
      toast(extractApiError(err), 'error');
    } finally {
      setAddingNote(false);
    }
  };

  return (
    <AppShell title="Incident Investigation" subtitle={alert ? `Alert ${alert.alertCode}` : 'Security incident workflow'}>
      <div className="space-y-5">
        <Link to="/alerts" className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Security Alerts
        </Link>

        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <div className="grid lg:grid-cols-3 gap-5">
            {/* Details & Timeline */}
            <div className="lg:col-span-2 space-y-5">
              <Card className="p-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-emerald-400">{alert.alertCode}</span>
                  <StatusBadge value={alert.severity} />
                  <StatusBadge value={alert.status} />
                  <span className="text-[11px] font-mono text-slate-400 px-2 py-0.5 rounded bg-charcoal border border-borderSubtle">
                    {alert.source}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white">{alert.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{alert.description}</p>
                <div className="grid sm:grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-lg bg-charcoal border border-borderSubtle">
                    <div className="text-slate-500">Related Account</div>
                    <div className="text-white font-medium mt-0.5">{alert.user?.username || 'Unlinked'}</div>
                    <div className="text-slate-400 text-[11px]">{alert.user?.department || ''}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-charcoal border border-borderSubtle">
                    <div className="text-slate-500">Risk Score</div>
                    <div className="mt-1.5"><RiskBar score={alert.riskScore} /></div>
                  </div>
                  <div className="p-3 rounded-lg bg-charcoal border border-borderSubtle">
                    <div className="text-slate-500">Detected Timestamp</div>
                    <div className="text-white font-mono mt-0.5">{formatDateTime(alert.detectedAt)}</div>
                  </div>
                </div>
              </Card>

              {alert.securityEvent && (
                <Card title="Associated Security Event Telemetry" className="p-5 text-xs space-y-2">
                  <div className="flex justify-between"><span className="text-slate-400">Event Type</span><span className="font-mono text-white">{alert.securityEvent.eventType}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">IP Address</span><span className="font-mono text-white">{alert.securityEvent.ipAddress || '—'}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Location</span><span className="text-white">{alert.securityEvent.location || '—'}</span></div>
                </Card>
              )}

              {/* Investigation Notes */}
              <Card title="Investigation Notes" subtitle="Append analyst findings and triage actions" className="p-5 space-y-4">
                <form onSubmit={handleAddNote} className="space-y-3">
                  <textarea
                    rows={3}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Document verification steps, IP correlation, or containment actions..."
                    className="cs-input w-full px-3 py-2 text-sm placeholder:text-slate-500"
                  />
                  <Button type="submit" size="sm" loading={addingNote} disabled={!noteContent.trim()}>
                    <MessageSquarePlus className="w-4 h-4" /> Add Note
                  </Button>
                </form>

                <div className="space-y-3 pt-2 border-t border-borderSubtle">
                  {(alert.notes || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No investigation notes added yet.</p>
                  ) : (
                    alert.notes.map((n) => (
                      <div key={n.id} className="p-3.5 rounded-lg bg-charcoal border border-borderSubtle">
                        <div className="flex items-center justify-between text-[11px] mb-1.5">
                          <span className="font-medium text-emerald-400">{n.author?.fullName || n.author?.username || 'Analyst'}</span>
                          <span className="font-mono text-slate-500">{formatDateTime(n.createdAt)}</span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">{n.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>

            {/* Triage Panel */}
            <Card title="Manage Incident" subtitle="Update workflow status & assignment" className="p-5 h-fit">
              <form onSubmit={handleSaveStatus} className="space-y-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Alert Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className="cs-input w-full px-3 py-2 text-sm">
                    {ALERT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Assigned Analyst</label>
                  <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className="cs-input w-full px-3 py-2 text-sm">
                    <option value="">Unassigned</option>
                    {analysts.map((a) => (
                      <option key={a.id} value={a.id}>{a.fullName} ({a.username})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Resolution Summary</label>
                  <textarea
                    rows={4}
                    value={resolutionSummary}
                    onChange={(e) => setResolutionSummary(e.target.value)}
                    placeholder="Summary of mitigation or reason for false positive..."
                    className="cs-input w-full px-3 py-2 text-sm placeholder:text-slate-500"
                  />
                </div>
                <Button type="submit" className="w-full" loading={saving}>
                  <Save className="w-4 h-4" /> Save Changes
                </Button>
              </form>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
