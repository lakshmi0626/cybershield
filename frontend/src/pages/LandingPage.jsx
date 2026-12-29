import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Activity,
  BrainCircuit,
  Lock,
  BellRing,
  FileBarChart2,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Activity,
    title: 'Real-Time Login Monitoring',
    desc: 'Capture every authentication event with device fingerprinting, browser/OS metadata, approximate geolocation, and live Socket.IO streaming.',
  },
  {
    icon: BrainCircuit,
    title: 'AI Anomaly Detection',
    desc: 'Dedicated Python FastAPI microservice powered by Scikit-learn Isolation Forest scores login velocity, failures, and unusual access patterns.',
  },
  {
    icon: ShieldCheck,
    title: 'Explainable Rule Engine',
    desc: 'Configurable 0–100 risk scoring combining brute-force bursts, new devices, unusual hours, and rapid location shifts.',
  },
  {
    icon: BellRing,
    title: 'Alert & Incident Workflow',
    desc: 'Full SOC lifecycle from New to Investigating, Resolved, or False Positive with analyst assignment and investigation notes.',
  },
  {
    icon: Lock,
    title: 'Hardened Security Architecture',
    desc: 'JWT + active session revocation, bcrypt hashing, RBAC, Helmet headers, rate limiting, and immutable audit logs.',
  },
  {
    icon: FileBarChart2,
    title: 'CSV & PDF Security Reports',
    desc: 'One-click downloadable compliance and incident summaries generated directly from PostgreSQL telemetry.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-borderSubtle bg-charcoal/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <span className="text-base font-bold text-white tracking-tight">CyberShield</span>
              <span className="hidden sm:inline text-xs text-slate-400 ml-2">Security Monitoring Platform</span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-slate-300 hover:text-white px-3 py-1.5 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-lg transition-colors"
            >
              Create Account
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-20 pb-16 lg:pt-28 lg:pb-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-mono mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            AI-Powered Defensive Authentication Monitoring
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-[1.08]">
            Detect suspicious logins before they become{' '}
            <span className="text-emerald-400">security incidents.</span>
          </h1>
          <p className="text-lg text-slate-400 mt-6 leading-relaxed max-w-2xl">
            CyberShield centralizes authentication telemetry, explainable risk rules, and
            Scikit-learn Isolation Forest anomaly detection into a unified SOC console built for
            registered organizational accounts.
          </p>
          <div className="flex flex-wrap items-center gap-4 mt-8">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-6 py-3 rounded-lg text-sm transition-colors"
            >
              Launch Security Console <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-surface hover:bg-surfaceAlt text-slate-200 border border-borderSubtle font-medium px-6 py-3 rounded-lg text-sm transition-colors"
            >
              Register Account
            </Link>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 mt-8 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Role-Based Access Control
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> PostgreSQL + Sequelize
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Real-Time Socket.IO Alerts
            </span>
          </div>
        </div>
      </section>

      {/* Architecture Capabilities */}
      <section className="max-w-7xl mx-auto px-6 py-16 border-t border-borderSubtle">
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-white">Enterprise-Grade Defensive Capabilities</h2>
          <p className="text-sm text-slate-400 mt-2">
            Designed exclusively for monitoring systems and accounts explicitly registered inside CyberShield.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="cs-card p-6 hover:border-emerald-500/35 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-emerald-400" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-borderSubtle py-8 px-6 text-center text-xs text-slate-500">
        CyberShield — Intelligent Security Monitoring Platform. Demo datasets included are clearly marked as simulated.
      </footer>
    </div>
  );
}
