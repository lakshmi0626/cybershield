import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound } from 'lucide-react';
import { authApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/ui';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setMessage(res.data.message);
      if (res.data.resetToken) {
        setToken(res.data.resetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.resetPassword({ token: token.trim(), newPassword });
      toast(res.data.message, 'success');
      navigate('/login');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <span className="text-lg font-bold text-white">CyberShield</span>
        </Link>

        <div className="cs-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <KeyRound className="w-5 h-5 text-emerald-400" />
            <div>
              <h1 className="text-lg font-bold text-white">
                {step === 'request' ? 'Reset your password' : 'Set a new password'}
              </h1>
              <p className="text-xs text-slate-400">All active sessions will be invalidated after reset.</p>
            </div>
          </div>

          {message && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200">
              {message}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Registered Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="cs-input w-full px-3 py-2.5 text-sm"
                  placeholder="you@company.com"
                />
              </div>
              <Button type="submit" className="w-full" loading={loading}>
                Generate Reset Token
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Reset Token</label>
                <input
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="cs-input w-full px-3 py-2 text-sm font-mono"
                  placeholder="Paste reset token"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  In non-production demo mode, the token is pre-filled above for verification.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">New Password (min 8 chars)</label>
                <input
                  type="password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="cs-input w-full px-3 py-2.5 text-sm"
                />
              </div>
              <Button type="submit" className="w-full" loading={loading}>
                Update Password
              </Button>
            </form>
          )}

          <p className="text-xs text-center text-slate-400">
            <Link to="/login" className="text-emerald-400 hover:text-emerald-300">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
