import React from 'react';
import { Loader2, AlertTriangle, Inbox, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { riskBand } from '../../utils/formatters';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  loading,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold',
    secondary: 'bg-surfaceAlt hover:bg-slate-800 text-slate-100 border border-borderSubtle',
    danger: 'bg-rose-600 hover:bg-rose-500 text-white',
    ghost: 'hover:bg-white/5 text-slate-300 hover:text-white',
  };
  const sizes = {
    sm: 'text-xs px-2.5 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-sm px-5 py-2.5',
  };
  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ children, className = '', title, subtitle, action }) {
  return (
    <div className={`cs-card ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-borderSubtle">
          <div>
            {title && <h3 className="text-sm font-semibold text-white">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function KpiCard({ label, value, icon: Icon, hint, accent = 'emerald', trend }) {
  const accents = {
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    sky: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    slate: 'text-slate-300 bg-slate-500/10 border-slate-500/20',
  };
  return (
    <div className="cs-card p-5 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${accents[accent] || accents.emerald}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div>
        <div className="text-2xl font-bold text-white font-mono tracking-tight">{value ?? '—'}</div>
        {(hint || trend) && (
          <p className="text-xs text-slate-400 mt-1">{hint || trend}</p>
        )}
      </div>
    </div>
  );
}

export function StatusBadge({ value }) {
  const v = String(value || '').toLowerCase();
  const map = {
    success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    healthy: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    investigating: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    degraded_fallback: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    suspicious: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    failed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    locked: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    suspended: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    high: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    critical: 'bg-rose-600/25 text-rose-200 border-rose-500/50',
    new: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    'false positive': 'bg-slate-500/20 text-slate-300 border-slate-500/30',
  };
  const cls = map[v] || 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border capitalize whitespace-nowrap ${cls}`}>
      {String(value || '—').replace(/_/g, ' ')}
    </span>
  );
}

export function RiskBar({ score = 0 }) {
  const band = riskBand(score);
  return (
    <div className="flex items-center gap-2 min-w-[96px]">
      <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${band.bar}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
      </div>
      <span className={`text-xs font-mono font-medium w-7 text-right ${band.color}`}>{score}</span>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search...', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="cs-input w-full pl-9 pr-3 py-2 text-sm placeholder:text-slate-500"
      />
    </div>
  );
}

export function LoadingState({ label = 'Loading telemetry...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
      <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function ErrorState({ message = 'Failed to load data.', onRetry }) {
  return (
    <div className="cs-card p-8 flex flex-col items-center justify-center text-center gap-3">
      <AlertTriangle className="w-8 h-8 text-rose-400" />
      <p className="text-sm text-slate-200 font-medium">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'No records found', description = 'Try adjusting your filters or search criteria.' }) {
  return (
    <div className="py-12 px-4 flex flex-col items-center justify-center text-center gap-2 text-slate-400">
      <Inbox className="w-8 h-8 opacity-50" />
      <p className="text-sm font-medium text-slate-200">{title}</p>
      <p className="text-xs max-w-sm">{description}</p>
    </div>
  );
}

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total, limit } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);
  return (
    <div className="flex items-center justify-between px-5 py-3 border-t border-borderSubtle text-xs text-slate-400">
      <span>
        Showing <strong className="text-slate-200">{start}–{end}</strong> of{' '}
        <strong className="text-slate-200">{total}</strong>
      </span>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </Button>
        <span className="font-mono px-1 text-slate-300">
          {page} / {totalPages}
        </span>
        <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, danger = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="cs-card max-w-md w-full p-6 space-y-4">
        <h3 className="text-base font-semibold text-white">{title}</h3>
        <p className="text-sm text-slate-400 leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} size="sm" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
