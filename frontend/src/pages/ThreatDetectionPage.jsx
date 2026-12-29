import React, { useEffect, useState } from 'react';
import { BrainCircuit, Sparkles, Info } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import { Card, Button, StatusBadge, RiskBar, LoadingState, EmptyState, Pagination } from '../components/common/ui';
import { aiApi } from '../api/endpoints';
import { extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/formatters';

export default function ThreatDetectionPage() {
  const { toast } = useToast();
  const [modelStatus, setModelStatus] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const [features, setFeatures] = useState({
    login_frequency_24h: 22,
    failed_login_frequency_1h: 6,
    hour_of_day: 2.5,
    is_new_device: 1,
    location_change_km: 3200,
    is_new_location: 1,
    active_sessions_count: 5,
    minutes_since_last_login: 8,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [statusRes, predRes] = await Promise.all([
        aiApi.status(),
        aiApi.predictions({ page, limit: 12 }),
      ]);
      setModelStatus(statusRes.data);
      setPredictions(predRes.data.data || []);
      setPagination(predRes.data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setRunning(true);
    try {
      const res = await aiApi.detect(features);
      setResult(res.data.raw || res.data.prediction);
      toast('Anomaly analysis completed.', 'success');
      loadData();
    } catch (err) {
      toast(extractApiError(err, 'Anomaly check failed.'), 'error');
    } finally {
      setRunning(false);
    }
  };

  const applyPreset = (type) => {
    if (type === 'normal') {
      setFeatures({
        login_frequency_24h: 3,
        failed_login_frequency_1h: 0,
        hour_of_day: 14,
        is_new_device: 0,
        location_change_km: 12,
        is_new_location: 0,
        active_sessions_count: 1,
        minutes_since_last_login: 720,
      });
    } else {
      setFeatures({
        login_frequency_24h: 34,
        failed_login_frequency_1h: 9,
        hour_of_day: 2.25,
        is_new_device: 1,
        location_change_km: 4800,
        is_new_location: 1,
        active_sessions_count: 6,
        minutes_since_last_login: 3,
      });
    }
  };

  return (
    <AppShell
      title="Threat Detection & AI Anomaly Engine"
      subtitle="Isolation Forest behavioral scoring combined with explainable risk indicators"
    >
      <div className="space-y-6">
        {/* Disclaimer & Model Status */}
        <div className="cs-card p-4 flex flex-wrap items-center justify-between gap-4 border-emerald-500/25">
          <div className="flex items-start gap-3">
            <BrainCircuit className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  {modelStatus?.model_name || 'IsolationForest-v1'}
                </span>
                <StatusBadge value={modelStatus?.model_ready ? 'healthy' : 'degraded_fallback'} />
              </div>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-500" />
                {modelStatus?.disclaimer || 'Synthetic-data baseline model; scores are advisory only and do not guarantee real-world threat certainty.'}
              </p>
            </div>
          </div>
          <div className="text-right font-mono text-xs text-slate-400">
            <div>Training samples: <span className="text-white">{modelStatus?.training_samples || 0}</span></div>
            <div>Source: <span className="text-emerald-400">{modelStatus?.data_source || 'synthetic'}</span></div>
          </div>
        </div>

        {/* Interactive Analyzer */}
        <div className="grid lg:grid-cols-5 gap-5">
          <Card
            title="Test Behavioral Anomaly Model"
            subtitle="Submit login telemetry features for real-time scoring"
            action={
              <div className="flex gap-1.5">
                <Button variant="secondary" size="sm" onClick={() => applyPreset('normal')}>Normal Preset</Button>
                <Button variant="secondary" size="sm" onClick={() => applyPreset('suspicious')}>High-Risk Preset</Button>
              </div>
            }
            className="lg:col-span-3"
          >
            <form onSubmit={handleAnalyze} className="p-5 grid sm:grid-cols-2 gap-4">
              {[
                { key: 'login_frequency_24h', label: 'Logins (Last 24h)', step: '1' },
                { key: 'failed_login_frequency_1h', label: 'Failed Logins (Last 1h)', step: '1' },
                { key: 'hour_of_day', label: 'Hour of Day (0–23.9)', step: '0.25' },
                { key: 'location_change_km', label: 'Location Shift (km)', step: '10' },
                { key: 'active_sessions_count', label: 'Concurrent Sessions', step: '1' },
                { key: 'minutes_since_last_login', label: 'Minutes Since Last Login', step: '1' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs text-slate-400 mb-1">{field.label}</label>
                  <input
                    type="number"
                    step={field.step}
                    value={features[field.key]}
                    onChange={(e) => setFeatures({ ...features, [field.key]: Number(e.target.value) })}
                    className="cs-input w-full px-3 py-2 text-sm font-mono"
                  />
                </div>
              ))}
              <div className="flex items-center gap-4 sm:col-span-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(features.is_new_device)}
                    onChange={(e) => setFeatures({ ...features, is_new_device: e.target.checked ? 1 : 0 })}
                    className="accent-emerald-500"
                  />
                  New unrecognized device
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(features.is_new_location)}
                    onChange={(e) => setFeatures({ ...features, is_new_location: e.target.checked ? 1 : 0 })}
                    className="accent-emerald-500"
                  />
                  New login location
                </label>
              </div>
              <div className="sm:col-span-2 pt-2">
                <Button type="submit" loading={running}>
                  <Sparkles className="w-4 h-4" /> Run Anomaly Detection
                </Button>
              </div>
            </form>
          </Card>

          <Card title="Prediction Result" subtitle="Advisory anomaly score & explanation" className="lg:col-span-2 p-5">
            {!result ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Submit a feature profile to inspect the Isolation Forest anomaly score and factor explanations.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-400">Normalized Risk</div>
                    <div className="text-3xl font-bold font-mono text-white">
                      {result.normalized_risk_score ?? result.normalizedRiskScore}/100
                    </div>
                  </div>
                  <StatusBadge value={result.risk_classification || result.riskClassification} />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-charcoal border border-borderSubtle">
                    <div className="text-slate-500">Flagged Anomaly</div>
                    <div className={`font-semibold mt-0.5 ${(result.is_anomaly ?? result.isAnomaly) ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {(result.is_anomaly ?? result.isAnomaly) ? 'YES' : 'NO'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-charcoal border border-borderSubtle">
                    <div className="text-slate-500">Raw Score</div>
                    <div className="font-mono text-white mt-0.5">
                      {result.anomaly_score ?? result.anomalyScore}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-300">Explanations</div>
                  {(result.explanations || []).length === 0 ? (
                    <p className="text-xs text-slate-400">No significant deviations from baseline profile.</p>
                  ) : (
                    result.explanations.map((exp, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-charcoal border border-borderSubtle text-xs">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-emerald-400">{exp.feature}</span>
                          <StatusBadge value={exp.contribution} />
                        </div>
                        <p className="text-slate-300">{exp.reason}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Historical Predictions Table */}
        <Card title="Stored Anomaly Predictions" subtitle="Persisted PostgreSQL model output history">
          {loading ? (
            <LoadingState />
          ) : predictions.length === 0 ? (
            <EmptyState title="No predictions recorded yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-charcoal/60 text-slate-400 border-b border-borderSubtle">
                  <tr>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Model</th>
                    <th className="px-4 py-3 font-medium">Verdict</th>
                    <th className="px-4 py-3 font-medium">Raw Score</th>
                    <th className="px-4 py-3 font-medium">Risk Score</th>
                    <th className="px-4 py-3 font-medium">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderSubtle">
                  {predictions.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-slate-300">{formatDateTime(p.createdAt)}</td>
                      <td className="px-4 py-3 font-mono text-slate-400">{p.modelName}</td>
                      <td className="px-4 py-3">
                        <span className={`font-semibold ${p.isAnomaly ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {p.isAnomaly ? 'Anomaly' : 'Normal'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">{Number(p.anomalyScore).toFixed(4)}</td>
                      <td className="px-4 py-3"><RiskBar score={p.normalizedRiskScore} /></td>
                      <td className="px-4 py-3"><StatusBadge value={p.riskClassification} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={pagination} onPageChange={setPage} />
        </Card>
      </div>
    </AppShell>
  );
}
