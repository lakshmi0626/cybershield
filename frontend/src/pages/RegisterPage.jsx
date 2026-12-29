import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { authApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/ui';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    department: 'Platform Engineering',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await authApi.register({
        fullName: form.fullName,
        username: form.username,
        email: form.email,
        department: form.department,
        password: form.password,
      });
      toast('Account registered successfully. Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(extractApiError(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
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
          <div>
            <h1 className="text-xl font-bold text-white">Create an account</h1>
            <p className="text-sm text-slate-400 mt-1">Register your organization account for monitored access.</p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
              <input name="fullName" required value={form.fullName} onChange={handleChange} className="cs-input w-full px-3 py-2 text-sm" placeholder="Priya Nair" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Username</label>
                <input name="username" required value={form.username} onChange={handleChange} className="cs-input w-full px-3 py-2 text-sm" placeholder="priya.nair" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Department</label>
                <input name="department" value={form.department} onChange={handleChange} className="cs-input w-full px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Work Email</label>
              <input name="email" type="email" required value={form.email} onChange={handleChange} className="cs-input w-full px-3 py-2 text-sm" placeholder="priya@company.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Password (min 8 chars)</label>
              <input name="password" type="password" minLength={8} required value={form.password} onChange={handleChange} className="cs-input w-full px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Confirm Password</label>
              <input name="confirmPassword" type="password" minLength={8} required value={form.confirmPassword} onChange={handleChange} className="cs-input w-full px-3 py-2 text-sm" />
            </div>

            <Button type="submit" className="w-full py-2.5 mt-2" loading={submitting}>
              Register Account
            </Button>
          </form>

          <p className="text-xs text-center text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
