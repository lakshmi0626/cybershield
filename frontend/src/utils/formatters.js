export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  security_analyst: 'Security Analyst',
  registered_user: 'Registered User',
};

export const ALERT_STATUSES = ['New', 'Investigating', 'Resolved', 'False Positive'];

export const SEVERITIES = ['critical', 'high', 'medium', 'low'];

export const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatRelative = (value) => {
  if (!value) return 'Never';
  const diffSec = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
};

export const riskBand = (score = 0) => {
  if (score >= 70) return { label: 'High', color: 'text-rose-400', bg: 'bg-rose-500/15 border-rose-500/30', bar: 'bg-rose-500' };
  if (score >= 30) return { label: 'Medium', color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/30', bar: 'bg-amber-500' };
  return { label: 'Low', color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/30', bar: 'bg-emerald-500' };
};

export const triggerBlobDownload = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};
