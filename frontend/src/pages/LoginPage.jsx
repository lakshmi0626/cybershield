import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, Eye, EyeOff, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../api/client';
import { Button } from '../components/common/ui';

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [location, setLocation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login({
        identifier: identifier.trim(),
        password,
        location: location || undefined,
      });
      const role = data.user?.roleName;
      toast(`Welcome back, ${data.user?.fullName || data.user?.username}`, 'success');
      if (role === 'super_admin' || role === 'security_analyst') {
        navigate('/dashboard');
      } else {
        navigate('/profile');
      }
    } catch (err) {
      setError(extractApiError(err, 'Sign-in failed. Please verify your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="leading-tight">
            <span className="text-lg font-bold text-white block">CyberShield</span>
            <span className="text-[11px] font-mono text-emerald-400">Security Operations Console</span>
          </div>
        </Link>

        <div className="cs-card p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-xl font-bold text-white">Sign in to your account</h1>
            <p className="text-sm text-slate-400 mt-1">
              Authentication events are monitored for account protection.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Username or Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="analyst@cybershield.local"
                  className="cs-input w-full pl-9 pr-3 py-2.5 text-sm placeholder:text-slate-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-300">Password</label>
                <Link to="/forgot-password" className="text-xs text-emerald-400 hover:text-emerald-300">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="cs-input w-full pl-9 pr-10 py-2.5 text-sm placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Approximate Location <span className="text-slate-500">(optional, for demo testing)</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="cs-input w-full pl-9 pr-3 py-2 text-sm text-slate-300"
                >
                  <option value="">Auto-detect from IP</option>
                  <option value="Bengaluru, IN">Bengaluru, IN</option>
                  <option value="Mumbai, IN">Mumbai, IN</option>
                  <option value="London, GB">London, GB</option>
                  <option value="New York, US">New York, US</option>
                  <option value="Singapore, SG">Singapore, SG</option>
                  <option value="Frankfurt, DE">Frankfurt, DE</option>
                </select>
              </div>
            </div>

            <Button type="submit" className="w-full py-2.5" loading={submitting}>
              Sign In
            </Button>
          </form>

          <p className="text-xs text-center text-slate-400">
            Don't have an account?{' '}
            <Link to="/register" className="text-emerald-400 hover:text-emerald-300 font-medium">
              Register here
            </Link>
          </p>
        </div>

        <p className="text-[11px] text-slate-500 text-center mt-4 leading-relaxed">
          Demo accounts are configured via environment variables (see README.md). Never use default credentials in production.
        </p>
      </div>
    </div>
  );
}
