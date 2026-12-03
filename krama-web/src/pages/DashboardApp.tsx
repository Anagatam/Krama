import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  MailWarning,
  Play,
  RefreshCw,
  RotateCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import { AnimatedGridCubes } from '../components/AnimatedGridCubes';
import { SectionStatusLight } from '../components/SectionStatusLight';
import { AuditEntry, AuthSession, ForecastPoint, generatePresetCSV, ObsPoint, parseCSV, PresetKind } from '../data/kramaData';
import { apiUrl, getApiBaseUrl, safeFetchJson } from '../data/kramaSandboxApi';

interface DashboardAppProps {
  session: AuthSession;
  onSignOut: () => void;
  onExitToPublic: () => void;
}

interface ApiKeyItem {
  key_id: string;
  name: string;
  role: string;
  key_prefix: string;
  created_at: string;
  last_used_at?: string | null;
  expires_at?: string | null;
  revoked: boolean;
}

type PortalTab = 'overview' | 'playground' | 'endpoints' | 'security';
type CodeLang = 'curl' | 'python' | 'node';
type PlaygroundEndpoint = '/v1/forecast' | '/v1/detect/anomalies' | '/v1/detect/changepoints' | '/v1/backtest';
type ModelType = 'krama' | 'neural_krama' | 'boosted_krama' | 'ensemble' | 'theta' | 'holt_winters' | 'ridge_ar' | 'intermittent';

const API_ENDPOINTS = [
  { method: 'POST', path: '/v1/forecast', desc: 'Calibrated forecast with changepoints, seasonality & conformal bounds' },
  { method: 'POST', path: '/v1/global/forecast', desc: 'Batch multi-series forecasting across dozens of SKUs/tickers' },
  { method: 'POST', path: '/v1/hierarchical/forecast', desc: 'Coherent hierarchical forecasts with bottom-up / MinT rollups' },
  { method: 'POST', path: '/v1/backtest', desc: 'Multi-fold rolling/expanding validation with per-horizon metrics' },
  { method: 'POST', path: '/v1/detect/anomalies', desc: 'Residual MAD z-score outlier & spike detection' },
  { method: 'POST', path: '/v1/detect/changepoints', desc: 'Binary-segmentation / BIC structural regime break detector' },
  { method: 'POST', path: '/v1/models/train', desc: 'Persist trained model artifact for `/v1/models/{id}/predict`' },
  { method: 'GET / POST', path: '/v1/datasets', desc: 'Store and retrieve validated JSON time-series datasets' },
  { method: 'POST', path: '/v1/api-keys/{id}/rotate', desc: 'Atomically mint a replacement API key and revoke the old secret' },
  { method: 'GET / POST', path: '/v1/billing/portal', desc: 'Stripe billing status & self-serve customer portal session' },
  { method: 'GET', path: '/v1/usage', desc: 'Real-time monthly forecast quota and rate-limit status' },
  { method: 'GET', path: '/v1/audit', desc: 'Tamper-evident SHA-256 hash-chained workspace audit log' },
];

const MODEL_OPTIONS: { id: ModelType; label: string }[] = [
  { id: 'krama', label: 'krama (MAP + Conformal)' },
  { id: 'ensemble', label: 'ensemble (6-Model Inverse MSE)' },
  { id: 'neural_krama', label: 'neural_krama (Non-linear AR)' },
  { id: 'boosted_krama', label: 'boosted_krama (Residual Trees)' },
  { id: 'theta', label: 'theta (Adaptive Theta)' },
  { id: 'holt_winters', label: 'holt_winters (Damped Trend)' },
  { id: 'ridge_ar', label: 'ridge_ar (L2 Autoregressive)' },
  { id: 'intermittent', label: 'intermittent (Croston / SBA)' },
];

function formatRelTime(iso?: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const ForecastMiniChart: React.FC<{ history: ObsPoint[]; forecast: ForecastPoint[] }> = ({ history, forecast }) => {
  if (!forecast.length) return null;
  const tail = history.slice(-18);
  const allVals = [
    ...tail.map((p) => p.y),
    ...forecast.flatMap((p) => [p.yhat, p.yhat_lower, p.yhat_upper]),
  ];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const span = Math.max(1e-3, maxVal - minVal);
  const w = 640;
  const h = 156;
  const padX = 18;
  const padY = 16;
  const totalN = tail.length + forecast.length;
  const xFor = (idx: number) => padX + (idx / Math.max(1, totalN - 1)) * (w - padX * 2);
  const yFor = (val: number) => h - padY - ((val - minVal) / span) * (h - padY * 2);

  const histPath = tail
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${xFor(idx).toFixed(1)},${yFor(p.y).toFixed(1)}`)
    .join(' ');
  const fcPoints = forecast.map((p, i) => ({ x: xFor(tail.length + i), p }));
  const fcLine = fcPoints
    .map((pt, i) => `${i === 0 ? `M${xFor(tail.length - 1).toFixed(1)},${yFor(tail[tail.length - 1]?.y ?? pt.p.yhat).toFixed(1)} L` : 'L'}${pt.x.toFixed(1)},${yFor(pt.p.yhat).toFixed(1)}`)
    .join(' ');
  const upperCoords = fcPoints.map((pt) => `${pt.x.toFixed(1)},${yFor(pt.p.yhat_upper).toFixed(1)}`).join(' ');
  const lowerCoords = [...fcPoints]
    .reverse()
    .map((pt) => `${pt.x.toFixed(1)},${yFor(pt.p.yhat_lower).toFixed(1)}`)
    .join(' ');
  const splitX = xFor(Math.max(0, tail.length - 1));

  return (
    <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3">
      <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-500 mb-2">
        <span>CONFORMAL TRAJECTORY PREVIEW ({tail.length}d history + {forecast.length}d horizon)</span>
        <span className="text-emerald-700 font-semibold">90% Conformal Band</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36 overflow-visible">
        <line x1={splitX} y1={padY - 4} x2={splitX} y2={h - padY + 4} stroke="#CBD5E1" strokeDasharray="3 3" />
        <polygon points={`${upperCoords} ${lowerCoords}`} fill="rgba(16, 185, 129, 0.16)" />
        <path d={histPath} fill="none" stroke="#475569" strokeWidth="2" />
        <path d={fcLine} fill="none" stroke="#059669" strokeWidth="2.4" />
        {fcPoints.map((pt, idx) => (
          <circle key={idx} cx={pt.x} cy={yFor(pt.p.yhat)} r="2.3" fill="#059669" />
        ))}
      </svg>
    </div>
  );
};

export const DashboardApp: React.FC<DashboardAppProps> = ({
  session,
  onSignOut,
  onExitToPublic,
}) => {
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [usage, setUsage] = useState<{
    forecasts_used: number;
    monthly_limit: number;
    models_stored: number;
    models_limit: number;
    rate_limit_per_minute: number;
    plan?: string;
  } | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [newKeyName, setNewKeyName] = useState('production-app');
  const [newKeyRole, setNewKeyRole] = useState<'analyst' | 'admin' | 'viewer'>('analyst');
  const [newKeyExpiry, setNewKeyExpiry] = useState<string>('90');
  const [mintedSecret, setMintedSecret] = useState<string | null>(null);
  const [auditInfo, setAuditInfo] = useState<{ chain_valid: boolean; entries: AuditEntry[] }>({
    chain_valid: true,
    entries: [],
  });

  // Playground state
  const [pgEndpoint, setPgEndpoint] = useState<PlaygroundEndpoint>('/v1/forecast');
  const [pgModel, setPgModel] = useState<ModelType>('krama');
  const [pgPreset, setPgPreset] = useState<PresetKind>('seasonal');
  const [pgHorizon, setPgHorizon] = useState<number>(14);
  const [codeLang, setCodeLang] = useState<CodeLang>('curl');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testForecast, setTestForecast] = useState<{ history: ObsPoint[]; forecast: ForecastPoint[] } | null>(null);
  const [testLatency, setTestLatency] = useState<number | null>(null);

  // Account & Billing state
  const [me, setMe] = useState<{
    email?: string;
    email_verified?: boolean;
    billing_status?: string;
  } | null>(null);
  const [billingStatus, setBillingStatus] = useState<{
    plan?: string;
    billing_status?: string;
    billing_current_period_end?: string | null;
    portal_available?: boolean;
    stripe_configured?: boolean;
  } | null>(null);
  const [endpointFilter, setEndpointFilter] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>('Live API Connected · krama.anagatam.workers.dev');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activePlan = (usage?.plan as AuthSession['plan'] | undefined) ?? session.plan;
  const baseUrl = getApiBaseUrl() || 'https://krama.anagatam.workers.dev';
  const pgFullUrl = getApiBaseUrl() ? apiUrl(pgEndpoint) : `https://krama.anagatam.workers.dev${pgEndpoint}`;
  const displayKey = mintedSecret || session.apiKey || '<YOUR_KRAMA_API_KEY>';

  const apiCall = useCallback(
    async (path: string, method = 'GET', body?: unknown) => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session.apiKey) headers['X-API-Key'] = session.apiKey;
      else if (session.bearerToken) headers.Authorization = `Bearer ${session.bearerToken}`;
      const res = await safeFetchJson(path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.ok) return res.data;
      throw new Error(res.detail);
    },
    [session]
  );

  const refreshAll = useCallback(async () => {
    try {
      const [u, au, ks, meRes, bilRes] = await Promise.all([
        apiCall('/v1/usage'),
        apiCall('/v1/audit?limit=25'),
        session.role === 'admin' ? apiCall('/v1/api-keys').catch(() => []) : Promise.resolve([]),
        apiCall('/v1/auth/me').catch(() => null),
        apiCall('/v1/billing/status').catch(() => null),
      ]);
      setUsage(u);
      setAuditInfo({ chain_valid: au.chain_valid, entries: au.entries.slice().reverse() });
      setApiKeys(ks);
      if (meRes) setMe(meRes);
      if (bilRes) setBillingStatus(bilRes);
    } catch (err) {
      setNotice(`Sync warning: ${(err as Error).message}`);
    }
  }, [apiCall, session.role]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleMintKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setBusy(true);
    try {
      const expDays = Number(newKeyExpiry);
      const payload: Record<string, unknown> = {
        name: newKeyName.trim(),
        role: newKeyRole,
      };
      if (Number.isFinite(expDays) && expDays > 0) payload.expires_in_days = expDays;
      const rec = await apiCall('/v1/api-keys', 'POST', payload);
      setMintedSecret(rec.api_key);
      setNewKeyName('');
      setNotice(`Created ${rec.role} key "${rec.name}" (${rec.key_prefix}…)`);
      await refreshAll();
    } catch (err) {
      setNotice(`Error creating key: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleRotateKey = async (keyId: string, keyName: string) => {
    setBusy(true);
    try {
      const rec = await apiCall(`/v1/api-keys/${keyId}/rotate`, 'POST', {});
      setMintedSecret(rec.api_key);
      setNotice(`Rotated "${keyName}" — old secret revoked, new secret issued.`);
      await refreshAll();
    } catch (err) {
      setNotice(`Rotation failed: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    setBusy(true);
    try {
      await apiCall(`/v1/api-keys/${keyId}`, 'DELETE');
      setNotice(`Revoked API key ${keyId}`);
      await refreshAll();
    } catch (err) {
      setNotice(`Error: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleUpgradePlan = async (targetPlan: 'free' | 'pro') => {
    setBusy(true);
    try {
      const res = await apiCall('/v1/billing/checkout', 'POST', {
        plan: targetPlan,
        success_url: window.location.href,
        cancel_url: window.location.href,
      });
      if (res.checkout_url) {
        window.location.href = res.checkout_url;
        return;
      }
      setNotice(res.message || `Plan updated to ${targetPlan.toUpperCase()}`);
      await refreshAll();
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleOpenBillingPortal = async () => {
    setBusy(true);
    try {
      const res = await apiCall('/v1/billing/portal', 'POST', {
        return_url: window.location.href,
      });
      if (res.portal_url) {
        window.location.href = res.portal_url;
        return;
      }
      setNotice(res.message || 'Billing portal session ready.');
    } catch (err) {
      setNotice(`Billing portal: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!session.email) return;
    setBusy(true);
    try {
      const res = await apiCall('/v1/auth/resend-verification', 'POST', {
        email: session.email,
      });
      setNotice(
        res.preview_code
          ? `Verification code issued (sandbox code: ${res.preview_code})`
          : res.message || 'Verification code sent to your email.'
      );
    } catch (err) {
      setNotice(`Verification resend: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handlePurgeData = async () => {
    setBusy(true);
    try {
      const res = await apiCall('/v1/tenants/me/data', 'DELETE');
      setNotice(`Purged ${res.datasets_deleted} datasets, ${res.models_deleted} models, ${res.jobs_deleted} jobs.`);
      await refreshAll();
    } catch (err) {
      setNotice(`Purge failed: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setNotice('New password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiCall('/v1/auth/change-password', 'POST', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setNotice(res.message || 'Password updated successfully.');
    } catch (err) {
      setNotice(`Password update failed: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setNotice('Type DELETE exactly to confirm permanent account deletion.');
      return;
    }
    setBusy(true);
    try {
      await apiCall('/v1/tenant', 'DELETE');
      onSignOut();
    } catch (err) {
      setNotice(`Account deletion failed: ${(err as Error).message}`);
      setBusy(false);
    }
  };

  const handleQuickTestApi = async () => {
    setBusy(true);
    const started = performance.now();
    try {
      const sample = parseCSV(generatePresetCSV(pgPreset, 45));
      const payload =
        pgEndpoint === '/v1/forecast'
          ? { periods: pgHorizon, data: sample, config: { model_type: pgModel, robust: true, interval_width: 0.9 } }
          : pgEndpoint === '/v1/detect/anomalies'
          ? { data: sample, z_threshold: 3.2 }
          : pgEndpoint === '/v1/detect/changepoints'
          ? { data: sample, penalty: 0.05 }
          : { data: sample, horizon: Math.min(10, pgHorizon), strategy: 'expanding', config: { model_type: pgModel } };

      const res = await apiCall(pgEndpoint, 'POST', payload);
      const elapsed = Math.round(performance.now() - started);
      setTestLatency(elapsed);

      if (pgEndpoint === '/v1/forecast' && Array.isArray(res.forecast)) {
        setTestForecast({ history: sample, forecast: res.forecast });
        setTestResult(
          JSON.stringify(
            {
              model_type: res.model_type,
              n_observations: res.n_observations,
              n_forecast: res.n_forecast,
              fit_time_ms: res.fit_time_ms,
              changepoints: res.changepoints,
              diagnostics: res.diagnostics,
              sample_predictions: res.forecast.slice(0, 4),
            },
            null,
            2
          )
        );
      } else {
        setTestForecast(null);
        setTestResult(JSON.stringify(res, null, 2));
      }

      setNotice(`POST ${pgEndpoint} -> 200 OK (${elapsed} ms)`);
      await refreshAll();
    } catch (err) {
      setNotice(`Test failed: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = (id: string, txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const snippets: Record<CodeLang, string> = useMemo(() => {
    const bodyObj =
      pgEndpoint === '/v1/forecast'
        ? {
            periods: pgHorizon,
            data: [
              { ds: '2026-01-01', y: 102.4 },
              { ds: '2026-01-02', y: 108.1 },
              { ds: '2026-01-03', y: 115.6 },
            ],
            config: { model_type: pgModel, robust: true, interval_width: 0.9 },
          }
        : pgEndpoint === '/v1/detect/anomalies'
        ? { data: [{ ds: '2026-01-01', y: 102.4 }, { ds: '2026-01-02', y: 190.5 }], z_threshold: 3.2 }
        : pgEndpoint === '/v1/detect/changepoints'
        ? { data: [{ ds: '2026-01-01', y: 102.4 }, { ds: '2026-01-02', y: 108.1 }], penalty: 0.05 }
        : { data: [{ ds: '2026-01-01', y: 102.4 }, { ds: '2026-01-02', y: 108.1 }], horizon: 7, strategy: 'expanding', config: { model_type: pgModel } };

    return {
      curl: `curl -X POST ${pgFullUrl} \\\n  -H "X-API-Key: ${displayKey}" \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(bodyObj, null, 2)}'`,
      python: `# pip install krama-forecast
from krama import KramaClient

client = KramaClient(
    base_url="${baseUrl}",
    api_key="${displayKey}",
)
result = client.${
        pgEndpoint === '/v1/forecast'
          ? `forecast(\n    data=[\n        {"ds": "2026-01-01", "y": 102.4},\n        {"ds": "2026-01-02", "y": 108.1},\n        {"ds": "2026-01-03", "y": 115.6},\n    ],\n    periods=${pgHorizon},\n    model_type="${pgModel}",\n    robust=True,\n    interval_width=0.9,\n)`
          : pgEndpoint === '/v1/detect/anomalies'
          ? 'detect_anomalies(df, z_threshold=3.2)'
          : pgEndpoint === '/v1/detect/changepoints'
          ? 'detect_changepoints(df, penalty=0.05)'
          : `backtest(df, horizon=${Math.min(10, pgHorizon)}, strategy="expanding")`
      }
print(result)`,
      node: `const res = await fetch("${pgFullUrl}", {
  method: "POST",
  headers: {
    "X-API-Key": "${displayKey}",
    "Content-Type": "application/json",
  },
  body: JSON.stringify(${JSON.stringify(bodyObj, null, 2)}),
});
const data = await res.json();
console.log(data);`,
    };
  }, [baseUrl, displayKey, pgEndpoint, pgFullUrl, pgHorizon, pgModel]);

  const quotaUsed = usage?.forecasts_used ?? 0;
  const quotaMax = usage?.monthly_limit ?? (activePlan === 'pro' ? 25000 : 500);
  const quotaPct = Math.min(100, Math.round((quotaUsed / Math.max(1, quotaMax)) * 100));
  const activeKeyCount = apiKeys.filter((k) => !k.revoked).length;
  const filteredEndpoints = API_ENDPOINTS.filter(
    (e) =>
      e.path.toLowerCase().includes(endpointFilter.toLowerCase()) ||
      e.desc.toLowerCase().includes(endpointFilter.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex flex-col">
      {/* Sticky Minimal Architectural Header */}
      <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200/90 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitToPublic}
            className="font-sans font-extrabold text-xl tracking-[-0.04em] text-slate-950 cursor-pointer flex items-center gap-2"
          >
            <span>
              krama<span className="text-slate-400">.</span>
            </span>
          </button>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 font-mono text-[10px] font-semibold text-slate-700">
            <SectionStatusLight />
            <span>API PORTAL</span>
          </span>
          <span className="hidden md:inline font-mono text-xs text-slate-500">{session.email}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-600 max-w-[360px] truncate">
            <Activity className="w-3 h-3 text-emerald-600 shrink-0" />
            <span className="truncate">{notice}</span>
          </span>

          <button
            type="button"
            onClick={() => void refreshAll()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-sans text-xs font-medium text-slate-600 cursor-pointer transition-colors"
            title="Refresh account usage & keys"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-sans text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Hero Strip matching Homepage Architectural Grid */}
      <section className="relative border-b border-slate-200/80 bg-white overflow-hidden">
        <AnimatedGridCubes />
        <div className="animate-glow-breathe absolute inset-x-0 top-0 h-[320px] pointer-events-none bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(79,70,229,0.06),transparent_70%)]" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-8 z-10 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200/90 font-mono text-[11px] text-slate-600 mb-3">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <span className="font-semibold text-slate-900">Edge API v1.1.0</span>
                <span className="text-slate-300">|</span>
                <span>Tenant {session.tenantId}</span>
              </div>
              <h1 className="font-sans font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-slate-900 leading-tight">
                Developer API Portal
              </h1>
              <p className="text-sm sm:text-[15px] text-slate-600 mt-1 max-w-2xl">
                Mint scoped keys, rotate credentials, run live requests across 8 solvers, and audit every API event.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy('baseUrl', baseUrl)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-slate-300 font-mono text-xs text-slate-700 cursor-pointer transition-colors"
              >
                <span className="text-indigo-600 font-semibold">API</span>
                <span className="font-semibold text-slate-950">{baseUrl}</span>
                {copiedId === 'baseUrl' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
              <a
                href={`${baseUrl}/docs`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 font-mono text-xs font-semibold text-slate-800 transition-colors"
              >
                <span>Swagger Docs</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
              </a>
            </div>
          </div>

          {/* 4-Card Architectural Telemetry Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="trata-box-container">
              <div className="trata-box p-4 h-full flex flex-col justify-between">
                <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-wider text-slate-400">
                  <span>Plan Tier</span>
                  <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="font-sans font-bold text-lg text-slate-950">
                    {activePlan === 'pro' ? 'Krama Pro' : 'Krama Open'}
                  </span>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {billingStatus?.billing_status?.toUpperCase() || 'ACTIVE'}
                  </span>
                </div>
              </div>
            </div>

            <div className="trata-box-container">
              <div className="trata-box p-4 h-full flex flex-col justify-between">
                <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-wider text-slate-400">
                  <span>Monthly Quota</span>
                  <Zap className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-baseline justify-between font-sans font-bold text-lg text-slate-950">
                    <span>{quotaUsed.toLocaleString()}</span>
                    <span className="font-mono text-[11px] font-normal text-slate-500">
                      / {quotaMax.toLocaleString()} ({quotaPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.max(3, quotaPct)}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="trata-box-container">
              <div className="trata-box p-4 h-full flex flex-col justify-between">
                <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-wider text-slate-400">
                  <span>Rate Ceiling</span>
                  <Activity className="w-3.5 h-3.5 text-indigo-500" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="font-sans font-bold text-lg text-slate-950">
                    {usage?.rate_limit_per_minute ?? 60} <span className="text-xs font-medium text-slate-500">req/min</span>
                  </span>
                  <span className="font-mono text-[10.5px] text-slate-500">
                    {usage?.models_stored ?? 0}/{usage?.models_limit ?? 10} models
                  </span>
                </div>
              </div>
            </div>

            <div className="trata-box-container">
              <div className="trata-box p-4 h-full flex flex-col justify-between">
                <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-wider text-slate-400">
                  <span>Active API Keys</span>
                  <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="font-sans font-bold text-lg text-slate-950">{activeKeyCount}</span>
                  {me?.email_verified ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-700">
                      <MailCheck className="w-3 h-3" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-amber-700">
                      <MailWarning className="w-3 h-3" /> Unverified
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Architectural Tab Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-slate-200/75 border border-slate-200/80 font-mono text-xs gap-1">
              {(
                [
                  ['overview', '01 · Keys & Plan'],
                  ['playground', '02 · Live Playground'],
                  ['endpoints', '03 · Endpoints & Audit'],
                  ['security', '04 · Account & Security'],
                ] as [PortalTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeTab === id
                      ? 'bg-white text-slate-950 font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Stage */}
      <main className="flex-1 bg-[#F8FAFC] drafting-dots">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-6 animate-panel-enter">
          {/* ─── TAB 1: KEYS & PLAN ─────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 trata-box-container">
                  <div className="trata-box overflow-hidden h-full flex flex-col justify-between">
                    <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200/90 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                        <span className="ml-2 font-mono text-[11px] font-semibold text-slate-600">
                          BILLING &amp; QUOTA ALLOCATION
                        </span>
                      </div>
                      <span className="font-mono text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-slate-950 text-white">
                        {activePlan === 'pro' ? 'KRAMA PRO' : 'KRAMA OPEN · FREE'}
                      </span>
                    </div>

                    <div className="p-6 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h2 className="font-sans font-bold text-xl text-slate-950">
                            {quotaUsed.toLocaleString()} / {quotaMax.toLocaleString()} forecasts used this month
                          </h2>
                          <p className="text-xs text-slate-500 mt-1">
                            Rate ceiling: <strong>{usage?.rate_limit_per_minute ?? 60} req/min</strong> · Saved models:{' '}
                            <strong>
                              {usage?.models_stored ?? 0} / {usage?.models_limit ?? 10}
                            </strong>
                            {billingStatus?.billing_current_period_end
                              ? ` · Renews ${new Date(billingStatus.billing_current_period_end).toLocaleDateString()}`
                              : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {activePlan !== 'pro' ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleUpgradePlan('pro')}
                              className="krama-shimmer-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50 shadow-sm"
                            >
                              <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{busy ? 'Opening Checkout…' : 'Upgrade to Pro ($3 / ₹250 mo)'}</span>
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 font-mono text-xs font-semibold text-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Pro Active</span>
                            </span>
                          )}
                          {billingStatus?.portal_available && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleOpenBillingPortal()}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-sans text-xs font-semibold text-slate-800 cursor-pointer disabled:opacity-50"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Manage Billing</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between font-mono text-[11px] text-slate-500">
                          <span>Monthly Forecast Quota</span>
                          <span>{quotaPct}%</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${Math.max(3, quotaPct)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="trata-box-container">
                  <div className="trata-box p-6 h-full flex flex-col justify-between gap-3">
                    <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                      Plan Comparison
                    </div>
                    <div className="space-y-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <div className="font-bold text-slate-950 flex items-center justify-between">
                          <span>Krama Open</span>
                          <span className="font-mono text-emerald-700">$0 / mo</span>
                        </div>
                        <div className="text-slate-500 mt-1">500 forecasts/mo · 60 req/min · All `/v1/*` APIs</div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-950 text-white">
                        <div className="font-bold flex items-center justify-between">
                          <span>Krama Pro</span>
                          <span className="font-mono text-emerald-400">$3 (₹250) / mo</span>
                        </div>
                        <div className="text-slate-300 mt-1">25,000 forecasts/mo · 300 req/min · Stripe Billing</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* API KEY VAULT */}
              <div className="trata-box-container">
                <div className="trata-box overflow-hidden">
                  <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-slate-700" />
                      <span className="font-mono text-[11px] font-semibold text-slate-700 uppercase">
                        API Key Vault · X-API-Key Credentials
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      SHA-256 hashed at rest · Supports instant zero-downtime rotation
                    </span>
                  </div>

                  <div className="p-6 space-y-5">
                    <form onSubmit={handleMintKey} className="flex flex-wrap items-center gap-2.5">
                      <input
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                        placeholder="Key label (e.g. prod-worker)"
                        className="flex-1 min-w-[180px] px-3.5 py-2 rounded-lg border border-slate-200 font-mono text-xs focus:outline-none focus:border-slate-950"
                      />
                      <select
                        value={newKeyRole}
                        onChange={(e) => setNewKeyRole(e.target.value as 'analyst' | 'admin' | 'viewer')}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono text-xs"
                        title="Key RBAC scope"
                      >
                        <option value="analyst">role: analyst</option>
                        <option value="admin">role: admin</option>
                        <option value="viewer">role: viewer</option>
                      </select>
                      <select
                        value={newKeyExpiry}
                        onChange={(e) => setNewKeyExpiry(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono text-xs"
                        title="Key expiration"
                      >
                        <option value="30">expires: 30d</option>
                        <option value="90">expires: 90d</option>
                        <option value="365">expires: 1y</option>
                        <option value="0">expires: never</option>
                      </select>
                      <button
                        type="submit"
                        disabled={busy}
                        className="krama-shimmer-btn px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        + Create API Key
                      </button>
                    </form>

                    {mintedSecret && (
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                        <div className="font-mono text-xs text-amber-950">
                          <strong>Copy your new API secret now (shown once):</strong>{' '}
                          <code className="bg-white px-2 py-0.5 rounded border border-amber-300 select-all">
                            {mintedSecret}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy('secret', mintedSecret)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 text-white font-mono text-[11px] font-semibold cursor-pointer"
                        >
                          {copiedId === 'secret' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === 'secret' ? 'Copied' : 'Copy Secret'}</span>
                        </button>
                      </div>
                    )}

                    <div className="divide-y divide-slate-100 font-mono text-xs">
                      {apiKeys.length === 0 ? (
                        <div className="py-4 text-slate-500">
                          {session.role === 'admin'
                            ? 'No API keys listed yet — create one above.'
                            : 'API keys are managed by tenant admins.'}
                        </div>
                      ) : (
                        apiKeys.map((k) => (
                          <div key={k.key_id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <strong className="text-slate-950">{k.name}</strong>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{k.key_prefix}…</span>
                              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                                {k.role}
                              </span>
                              {k.revoked ? (
                                <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">REVOKED</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                                  ACTIVE
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 ml-1">
                                <Clock className="w-3 h-3" />
                                Used: {formatRelTime(k.last_used_at)}
                              </span>
                              {k.expires_at && (
                                <span className="text-[11px] text-amber-700">
                                  · Exp: {formatRelTime(k.expires_at)}
                                </span>
                              )}
                            </div>

                            {!k.revoked && (
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleRotateKey(k.key_id, k.name)}
                                  className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 font-semibold cursor-pointer disabled:opacity-50"
                                  title="Mint replacement key and revoke this one"
                                >
                                  <RotateCw className="w-3.5 h-3.5" />
                                  <span>Rotate</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleRevokeKey(k.key_id)}
                                  className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Revoke</span>
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 2: LIVE API PLAYGROUND ─────────────────────────────── */}
          {activeTab === 'playground' && (
            <div className="trata-box-container">
              <div className="trata-box group overflow-hidden">
                <div className="px-4 sm:px-5 py-3 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 select-none" aria-hidden="true">
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 group-hover:bg-[#FF5F56] group-hover:border-[#E0443E]" />
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 delay-[35ms] group-hover:bg-[#FFBD2E] group-hover:border-[#DEA123]" />
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 delay-[70ms] group-hover:bg-[#27C93F] group-hover:border-[#1AAB29]" />
                    </div>
                    <span className="h-4 w-px bg-slate-200/90" />
                    <span className="font-mono text-[11px] font-semibold text-slate-700">
                      LIVE INTERACTIVE API WORKBENCH
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="p-0.5 rounded-lg bg-slate-200/75 border border-slate-200/80 inline-flex gap-0.5">
                      {(['curl', 'python', 'node'] as CodeLang[]).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setCodeLang(lang)}
                          className={`px-3 py-1 rounded-md font-mono text-[11px] font-semibold uppercase cursor-pointer transition ${
                            codeLang === lang ? 'bg-white text-slate-950 shadow-2xs' : 'text-slate-600 hover:text-slate-950'
                          }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy('snippet', snippets[codeLang])}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-mono text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      {copiedId === 'snippet' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === 'snippet' ? 'Copied' : 'Copy Code'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleQuickTestApi()}
                      className="krama-shimmer-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{busy ? 'Running…' : 'Run Live Request'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
                    <label className="space-y-1 block">
                      <span className="text-[10.5px] uppercase text-slate-500 font-semibold">Endpoint</span>
                      <select
                        value={pgEndpoint}
                        onChange={(e) => setPgEndpoint(e.target.value as PlaygroundEndpoint)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900"
                      >
                        <option value="/v1/forecast">POST /v1/forecast</option>
                        <option value="/v1/detect/anomalies">POST /v1/detect/anomalies</option>
                        <option value="/v1/detect/changepoints">POST /v1/detect/changepoints</option>
                        <option value="/v1/backtest">POST /v1/backtest</option>
                      </select>
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-[10.5px] uppercase text-slate-500 font-semibold">Model Engine</span>
                      <select
                        value={pgModel}
                        disabled={pgEndpoint === '/v1/detect/anomalies' || pgEndpoint === '/v1/detect/changepoints'}
                        onChange={(e) => setPgModel(e.target.value as ModelType)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 disabled:opacity-50"
                      >
                        {MODEL_OPTIONS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-[10.5px] uppercase text-slate-500 font-semibold">Test Dataset</span>
                      <select
                        value={pgPreset}
                        onChange={(e) => setPgPreset(e.target.value as PresetKind)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900"
                      >
                        <option value="seasonal">Seasonal Demand (45d)</option>
                        <option value="break">Structural Break Shift</option>
                        <option value="spikes">Outlier Spikes (+4σ)</option>
                        <option value="equity">Equity Regime Trend</option>
                      </select>
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-[10.5px] uppercase text-slate-500 font-semibold">Horizon</span>
                      <select
                        value={pgHorizon}
                        onChange={(e) => setPgHorizon(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-900"
                      >
                        <option value={7}>7 periods</option>
                        <option value={14}>14 periods</option>
                        <option value={30}>30 periods</option>
                      </select>
                    </label>
                  </div>

                  <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                    <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between font-mono text-[10.5px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Generated {codeLang.toUpperCase()} Request</span>
                      </span>
                      <span>{pgFullUrl}</span>
                    </div>
                    <pre className="p-4 text-slate-100 font-mono text-[11.5px] overflow-x-auto leading-relaxed">
                      {snippets[codeLang]}
                    </pre>
                  </div>

                  {testForecast && <ForecastMiniChart history={testForecast.history} forecast={testForecast.forecast} />}

                  {testResult && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                      <div className="flex items-center justify-between font-mono text-xs font-bold text-emerald-800">
                        <span className="inline-flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Live Edge Response (200 OK)</span>
                        </span>
                        {testLatency !== null && <span>{testLatency} ms</span>}
                      </div>
                      <pre className="font-mono text-[11px] text-slate-800 overflow-x-auto leading-relaxed max-h-72">
                        {testResult}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 3: ENDPOINTS & TAMPER-EVIDENT AUDIT ────────────────── */}
          {activeTab === 'endpoints' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 trata-box-container">
                <div className="trata-box p-6 space-y-4 h-full">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-sans font-bold text-lg text-slate-950">REST API Endpoints</h2>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <a
                        href={`${baseUrl}/docs`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-slate-400 text-slate-800 font-semibold"
                      >
                        Swagger /docs ↗
                      </a>
                      <a
                        href={`${baseUrl}/openapi.json`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-slate-400 text-slate-600"
                      >
                        openapi.json
                      </a>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={endpointFilter}
                      onChange={(e) => setEndpointFilter(e.target.value)}
                      placeholder="Filter endpoints (e.g. forecast, rotate, audit)..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 font-mono text-xs focus:outline-none focus:border-slate-950"
                    />
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {filteredEndpoints.map((ep) => (
                      <div key={ep.path} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                        <div className="font-mono font-semibold text-slate-900 shrink-0">
                          <span className="inline-block min-w-[74px] text-[10px] font-bold uppercase text-emerald-700">
                            {ep.method}
                          </span>
                          <span>{ep.path}</span>
                        </div>
                        <span className="text-slate-500 text-[11.5px]">{ep.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 trata-box-container">
                <div className="trata-box p-6 space-y-4 h-full flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-sans font-bold text-lg text-slate-950">Tamper-Evident Audit</h2>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 font-mono text-[10.5px] font-bold text-emerald-700">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {auditInfo.chain_valid ? 'CHAIN VERIFIED' : 'CHECK CHAIN'}
                      </span>
                    </div>

                    {auditInfo.entries.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Run an API call in the Playground or send a request with your API key to record cryptographically chained events.
                      </p>
                    ) : (
                      <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 font-mono text-[11px]">
                        {auditInfo.entries.slice(0, 15).map((e) => (
                          <div key={e.seq} className="py-2.5 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-slate-900 truncate">
                                #{e.seq} {e.action}
                              </strong>
                              <span className="text-slate-400 shrink-0">{e.entry_hash.slice(0, 12)}…</span>
                            </div>
                            <div className="text-[10px] text-slate-500 flex justify-between">
                              <span>{e.actor}</span>
                              <span>{formatRelTime(e.created_at)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5" /> Clear stored datasets &amp; models
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handlePurgeData()}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-rose-300 hover:text-rose-700 font-mono text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Purge Stored Data
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 4: ACCOUNT & SECURITY ──────────────────────────────── */}
          {activeTab === 'security' && (
            <div className="space-y-5">
              <div className="trata-box-container">
                <div className="trata-box p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-600" />
                      <h2 className="font-sans font-bold text-lg text-slate-950">Active Edge Security Architecture</h2>
                    </div>
                    {!me?.email_verified && me && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResendVerification()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 font-mono text-xs font-semibold cursor-pointer"
                      >
                        <MailWarning className="w-3.5 h-3.5" />
                        <span>Resend Email Verification</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {[
                      ['HSTS + TLS 1.3 Edge', 'Strict-Transport-Security & DENY framing headers active on all responses.'],
                      ['API Key Hashing & Expiry', 'Keys stored as SHA-256 digests with optional TTL & atomic rotation.'],
                      ['Brute-Force Protection', 'PBKDF2-100k password hashes, per-IP limits & 5-attempt OTP lockout.'],
                      ['Stripe Webhook Defense', 'Constant-time HMAC verification with 5-minute replay timestamp guard.'],
                    ].map(([title, desc]) => (
                      <div key={title} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                        <div className="font-semibold text-slate-950 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{title}</span>
                        </div>
                        <p className="text-[11.5px] text-slate-500 leading-relaxed">{desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="trata-box-container">
                  <form onSubmit={handleChangePassword} className="trata-box p-6 space-y-4 h-full">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-slate-700" />
                      <h2 className="font-sans font-bold text-base text-slate-950">Change Password</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Current password"
                        className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-950"
                      />
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (min 8 chars)"
                        className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-950"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="krama-shimmer-btn px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Update Password
                    </button>
                  </form>
                </div>

                <div className="trata-box-container">
                  <form onSubmit={handleDeleteTenant} className="trata-box p-6 space-y-4 h-full border-rose-200">
                    <div className="flex items-center gap-2 text-rose-700">
                      <AlertTriangle className="w-4 h-4" />
                      <h2 className="font-sans font-bold text-base">Delete Account &amp; Data</h2>
                    </div>
                    <p className="text-xs text-slate-600">
                      Permanently deletes your workspace, API keys, datasets, models, and audit logs. Type{' '}
                      <strong className="font-mono text-rose-700">DELETE</strong> to confirm.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="text"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        placeholder="Type DELETE"
                        className="px-3 py-2 rounded-lg border border-rose-200 font-mono text-xs focus:outline-none focus:border-rose-500"
                      />
                      <button
                        type="submit"
                        disabled={busy || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                        className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-40"
                      >
                        Delete Account Permanently
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
