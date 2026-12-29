import React, { useState } from 'react';
import { FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, Button } from '../components/common/ui';
import { reportsApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { triggerBlobDownload } from '../utils/formatters';

const REPORTS = [
  {
    type: 'login-activity',
    title: 'Login Activity Report',
    desc: 'Comprehensive export of tracked authentication attempts including browser, OS, IP, location, and risk score.',
  },
  {
    type: 'failed-logins',
    title: 'Failed Login Report',
    desc: 'Focused audit of failed and locked-out authentication attempts to identify repeated credential probing.',
  },
  {
    type: 'security-incidents',
    title: 'Security Incident Report',
    desc: 'Alert lifecycle summary including severity, category, detection source, status, and assigned analyst.',
  },
  {
    type: 'anomaly-detection',
    title: 'Anomaly Detection Report',
    desc: 'Export of Isolation Forest model predictions, normalized risk scores, and synthetic-data advisory notes.',
  },
  {
    type: 'monthly-summary',
    title: 'Monthly Security Summary',
    desc: 'Executive 30-day KPI snapshot aggregating registered users, authentication volume, alerts, and AI anomalies.',
  },
];

export default function ReportsAnalyticsPage() {
  const { toast } = useToast();
  const [busyKey, setBusyKey] = useState(null);

  const handleExport = async (type, format) => {
    const key = `${type}-${format}`;
    setBusyKey(key);
    try {
      const res = await reportsApi.export(type, format);
      const dateStr = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(res.data, `cybershield-${type}-${dateStr}.${format}`);
      toast(`Downloaded ${type} (${format.toUpperCase()}).`, 'success');
    } catch (err) {
      toast(extractApiError(err, 'Failed to generate report.'), 'error');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <AppShell title="Reports & Analytics" subtitle="Generate downloadable CSV and PDF security reports from live database records">
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {REPORTS.map((r) => (
          <Card key={r.type} className="p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
                <FileDown className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-base font-semibold text-white">{r.title}</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">{r.desc}</p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-borderSubtle">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                loading={busyKey === `${r.type}-csv`}
                onClick={() => handleExport(r.type, 'csv')}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Export CSV
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                loading={busyKey === `${r.type}-pdf`}
                onClick={() => handleExport(r.type, 'pdf')}
              >
                <FileText className="w-3.5 h-3.5" /> Export PDF
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
