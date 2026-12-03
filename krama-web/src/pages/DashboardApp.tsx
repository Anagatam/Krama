import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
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
} from 'lucide-react';
import { AnimatedGridCubes } from '../components/AnimatedGridCubes';
import { ForecastManifoldCanvas, SimPoint } from '../components/ForecastManifoldCanvas';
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

const TAB_META: Record<PortalTab, { code: string; title: string; desc: string }> = {
  overview: {
    code: '01 / CREDENTIALS & QUOTA',
    title: 'API Keys & Usage',
    desc: 'Create scoped X-API-Key secrets, rotate credentials atomically, and monitor your monthly quota.',
  },
  playground: {
    code: '02 / LIVE WORKBENCH',
    title: 'Interactive API Playground',
    desc: 'Test any solver or detection endpoint live against the Cloudflare Edge runtime and copy SDK snippets.',
  },
  endpoints: {
    code: '03 / SURFACE & LEDGER',
    title: 'REST Reference & Audit Chain',
    desc: 'Explore OpenAPI v1.1.0 routes and inspect SHA-256 hash-chained workspace audit events.',
  },
  security: {
    code: '04 / BILLING & SECURITY',
    title: 'Plan, Security & Workspace',
    desc: 'Manage Stripe Pro billing, email verification, password rotation, and GDPR deletion controls.',
  },
};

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
  { id: 'ensemble', label: 'ensemble (6-Model Blend)' },
  { id: 'neural_krama', label: 'neural_krama' },
  { id: 'boosted_krama', label: 'boosted_krama' },
  { id: 'theta', label: 'theta' },
  { id: 'holt_winters', label: 'holt_winters' },
  { id: 'ridge_ar', label: 'ridge_ar' },
  { id: 'intermittent', label: 'intermittent' },
];

function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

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
  const [mintedKeyId, setMintedKeyId] = useState<string | null>(null);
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
  const [testForecast, setTestForecast] = useState<{
    history: ObsPoint[];
    forecast: ForecastPoint[];
    changepoints: string[];
  } | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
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
  const [notice, setNotice] = useState<string>('Edge API Online · v1.1.0');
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
      setMintedKeyId(rec.key_id);
      setNewKeyName('');
      setNotice(`Created ${rec.role} key "${rec.name}"`);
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
      setMintedKeyId(rec.key_id);
      setNotice(`Rotated "${keyName}" — old secret revoked`);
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
          ? `Verification code issued (code: ${res.preview_code})`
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
      setNotice(`Purged ${res.datasets_deleted} datasets, ${res.models_deleted} models, ${res.jobs_deleted} jobs`);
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
        setTestForecast({
          history: sample,
          forecast: res.forecast,
          changepoints: Array.isArray(res.changepoints) ? res.changepoints : [],
        });
        setShowRawJson(false);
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
        setShowRawJson(true);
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

  const canvasSeries: SimPoint[] = useMemo(() => {
    if (!testForecast) return [];
    const breakSet = new Set(testForecast.changepoints);
    const tail = testForecast.history.slice(-30);
    const pts: SimPoint[] = tail.map((p, idx) => ({
      t: idx,
      label: p.ds.slice(5),
      observed: p.y,
      kramaHat: p.y,
      kramaLower: p.y,
      kramaUpper: p.y,
      legacyHat: p.y,
      isBreak: breakSet.has(p.ds),
    }));
    testForecast.forecast.forEach((f, i) => {
      pts.push({
        t: tail.length + i,
        label: f.ds.slice(5),
        kramaHat: f.yhat,
        kramaLower: f.yhat_lower,
        kramaUpper: f.yhat_upper,
        legacyHat: f.trend ?? f.yhat,
      });
    });
    return pts;
  }, [testForecast]);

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
  const meta = TAB_META[activeTab];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex flex-col">
      {/* Minimal Sticky Top Navigation (matching Homepage Navbar weight) */}
      <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExitToPublic}
            className="font-sans font-extrabold text-xl tracking-[-0.04em] text-slate-950 cursor-pointer shrink-0"
          >
            krama<span className="text-slate-400">.</span>
          </button>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="hidden md:inline font-mono text-xs text-slate-500 truncate max-w-[200px]">
            {session.email}
          </span>
        </div>

        {/* Center Spring-Animated Pill Switcher (identical to CompanyPricingSection toggle) */}
        <nav className="hidden lg:inline-flex items-center p-1 rounded-full bg-slate-100/90 border border-slate-200/90">
          {(
            [
              ['overview', 'Keys & Usage'],
              ['playground', 'Playground'],
              ['endpoints', 'Endpoints & Audit'],
              ['security', 'Billing & Security'],
            ] as [PortalTab, string][]
          ).map(([id, label]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative px-4 py-1.5 rounded-full font-mono text-[11px] transition-colors cursor-pointer focus:outline-none ${
                  active ? 'text-white font-semibold' : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="portalNavPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-slate-950"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/90 font-mono text-[11px] text-slate-600 max-w-[260px] truncate">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate">{notice}</span>
          </span>

          <button
            type="button"
            onClick={() => void refreshAll()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 font-sans text-xs font-medium text-slate-600 cursor-pointer transition-colors"
            title="Refresh workspace state"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 font-sans text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Mobile Tab Strip (only below lg) */}
      <div className="lg:hidden border-b border-slate-200/80 bg-white px-4 py-2.5 overflow-x-auto">
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 border border-slate-200">
          {(
            [
              ['overview', 'Keys & Usage'],
              ['playground', 'Playground'],
              ['endpoints', 'Endpoints & Audit'],
              ['security', 'Billing & Security'],
            ] as [PortalTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-1 rounded-full font-mono text-[11px] whitespace-nowrap cursor-pointer ${
                activeTab === id ? 'bg-slate-950 text-white font-semibold' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Calm Architectural Hero Header Band (same grid & aura as Homepage Hero, compact height) */}
      <section className="relative border-b border-dotted border-black/15 bg-white overflow-hidden">
        <AnimatedGridCubes />
        <div className="animate-glow-breathe absolute inset-x-0 top-0 h-[260px] pointer-events-none bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(79,70,229,0.065),transparent_70%)]" />

        <div className="relative max-w-6xl mx-auto px-6 sm:px-8 lg:px-10 py-10 sm:py-12 z-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-50 border border-slate-200/90 text-[11px] font-mono uppercase tracking-wider text-slate-600 mb-4">
              <SectionStatusLight />
              <span>{meta.code}</span>
            </div>
            <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-[42px] tracking-[-0.035em] text-slate-900 leading-[1.08]">
              {meta.title}
            </h1>
            <p className="text-[15.5px] sm:text-[16.5px] text-slate-600 leading-relaxed mt-2">
              {meta.desc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy('baseUrl', baseUrl)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-[12px] font-mono text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 hover:bg-white transition-all cursor-pointer"
            >
              <span className="text-indigo-500 font-semibold">$</span>
              <span>{baseUrl}</span>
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
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-[12.5px] font-medium text-slate-700 transition-colors"
            >
              <span>API Reference</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>
        </div>
      </section>

      {/* Calm #FAFAFC Workspace Stage (matching CompanyPricingSection background & rhythm) */}
      <main className="flex-1 bg-[#FAFAFC] py-10 sm:py-12">
        <div className="max-w-6xl w-full mx-auto px-6 sm:px-8 lg:px-10 animate-panel-enter">
          {/* ─── TAB 1: KEYS & USAGE (ONE UNIFIED SHOWCASE WINDOW) ─────── */}
          {activeTab === 'overview' && (
            <div className="trata-box-container">
              <div className="trata-box group overflow-hidden">
                {/* Mac Window Chrome Top */}
                <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="flex items-center gap-2 select-none" aria-hidden="true">
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 group-hover:bg-[#FF5F56] group-hover:border-[#E0443E]" />
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 delay-[35ms] group-hover:bg-[#FFBD2E] group-hover:border-[#DEA123]" />
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 delay-[70ms] group-hover:bg-[#27C93F] group-hover:border-[#1AAB29]" />
                    </div>
                    <span className="h-4 w-px bg-slate-200/90" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-700">
                      {activePlan === 'pro' ? 'KRAMA PRO WORKSPACE' : 'KRAMA OPEN · FREE TIER'}
                    </span>
                    {me?.email_verified ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-emerald-700">
                        <MailCheck className="w-3.5 h-3.5" /> Verified
                      </span>
                    ) : me ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResendVerification()}
                        className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-amber-700 hover:underline cursor-pointer"
                      >
                        <MailWarning className="w-3.5 h-3.5" /> Verify Email
                      </button>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activePlan !== 'pro' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleUpgradePlan('pro')}
                        className="krama-shimmer-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Upgrade to Pro ($3 / ₹250 mo)</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 font-mono text-[11px] font-semibold text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Pro Active
                      </span>
                    )}
                    {billingStatus?.portal_available && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleOpenBillingPortal()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-sans text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Billing Portal</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Key Mint Bar & Quota Progress */}
                <div className="p-6 sm:p-7 border-b border-[#EAEAEA] bg-white space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <form onSubmit={handleMintKey} className="flex flex-wrap items-center gap-2.5 flex-1">
                      <div className="relative flex-1 min-w-[200px] max-w-sm">
                        <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          value={newKeyName}
                          onChange={(e) => setNewKeyName(e.target.value)}
                          placeholder="New API key label (e.g. prod-worker)"
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-200 font-mono text-xs focus:outline-none focus:border-slate-950"
                        />
                      </div>
                      <select
                        value={newKeyRole}
                        onChange={(e) => setNewKeyRole(e.target.value as 'analyst' | 'admin' | 'viewer')}
                        className="px-3 py-2.5 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-700"
                      >
                        <option value="analyst">analyst</option>
                        <option value="admin">admin</option>
                        <option value="viewer">viewer</option>
                      </select>
                      <select
                        value={newKeyExpiry}
                        onChange={(e) => setNewKeyExpiry(e.target.value)}
                        className="px-3 py-2.5 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-700"
                      >
                        <option value="30">30d TTL</option>
                        <option value="90">90d TTL</option>
                        <option value="365">1y TTL</option>
                        <option value="0">No expiry</option>
                      </select>
                      <button
                        type="submit"
                        disabled={busy}
                        className="krama-shimmer-btn px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        + Issue Key
                      </button>
                    </form>

                    <div className="min-w-[200px] space-y-1.5">
                      <div className="flex justify-between font-mono text-[11px] text-slate-500">
                        <span>Monthly Forecast Quota</span>
                        <strong className="text-slate-900">{quotaPct}%</strong>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.max(3, quotaPct)}%` }} />
                      </div>
                    </div>
                  </div>

                  {mintedSecret && (
                    <div className="p-4 rounded-xl bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3">
                      <div className="font-mono text-xs space-x-2">
                        <span className="text-emerald-400 font-bold uppercase tracking-wider text-[10.5px]">
                          Copy Secret Once:
                        </span>
                        <code className="px-2 py-1 rounded bg-white/10 border border-white/15 select-all text-slate-100">
                          {mintedSecret}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('secret', mintedSecret)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-slate-950 font-mono text-[11px] font-semibold cursor-pointer hover:bg-slate-100"
                      >
                        {copiedId === 'secret' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === 'secret' ? 'Copied' : 'Copy Key'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Homepage-Style Architectural Key Ledger Table */}
                <div className="overflow-x-auto bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#EAEAEA] text-[11px] font-mono font-bold text-[#888888] uppercase bg-[#FAFBFD]">
                        <th className="py-3.5 px-6">Key Name</th>
                        <th className="py-3.5 px-6">Secret Prefix</th>
                        <th className="py-3.5 px-6">Scope</th>
                        <th className="py-3.5 px-6">Last Used</th>
                        <th className="py-3.5 px-6">Expires</th>
                        <th className="py-3.5 px-6">Status</th>
                        <th className="py-3.5 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F0F0] text-xs font-mono">
                      {apiKeys.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 px-6 text-center text-slate-500">
                            {session.role === 'admin'
                              ? 'No API keys issued yet — create your first credential above.'
                              : 'API keys are managed by tenant admins.'}
                          </td>
                        </tr>
                      ) : (
                        apiKeys.map((k) => {
                          const isFresh = mintedKeyId === k.key_id;
                          return (
                            <tr key={k.key_id} className="bg-white hover:bg-[#FAFAFA] transition-colors">
                              <td className={`py-3.5 px-6 font-bold text-slate-950 ${isFresh ? 'bg-[#FFF3B0]/70' : ''}`}>
                                {k.name}
                              </td>
                              <td className="py-3.5 px-6 text-slate-700">{k.key_prefix}…</td>
                              <td className="py-3.5 px-6 text-slate-600">{k.role}</td>
                              <td className="py-3.5 px-6 text-slate-500">{formatShortDate(k.last_used_at)}</td>
                              <td className="py-3.5 px-6 text-slate-500">{k.expires_at ? formatShortDate(k.expires_at) : 'Never'}</td>
                              <td className="py-3.5 px-6">
                                {k.revoked ? (
                                  <span className="inline-flex px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[11px] font-bold">
                                    REVOKED
                                  </span>
                                ) : (
                                  <span className="inline-flex px-2 py-0.5 rounded bg-slate-950 text-white text-[11px] font-semibold">
                                    ACTIVE
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-6 text-right">
                                {!k.revoked && (
                                  <div className="inline-flex items-center gap-3">
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => void handleRotateKey(k.key_id, k.name)}
                                      className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 font-semibold cursor-pointer disabled:opacity-50"
                                      title="Rotate secret atomically"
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
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Integrated 4-Column Bottom Metric Bar (identical to Homepage Hero card) */}
                <div className="border-t border-slate-200/90 bg-slate-50/85 grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-slate-200/90">
                  {[
                    { val: `${quotaUsed.toLocaleString()} / ${quotaMax.toLocaleString()}`, label: 'Forecasts this month' },
                    { val: `${usage?.rate_limit_per_minute ?? 60} req/min`, label: 'Edge sliding-window limit' },
                    { val: `${activeKeyCount}`, label: 'Active SHA-256 credentials' },
                    { val: `${usage?.models_stored ?? 0} / ${usage?.models_limit ?? 10}`, label: 'Persisted models' },
                  ].map((stat) => (
                    <div key={stat.label} className="px-5 py-3.5 flex items-baseline gap-2.5">
                      <span className="font-mono font-bold text-sm text-slate-900">{stat.val}</span>
                      <span className="text-[12px] text-slate-600 truncate">{stat.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 2: SPLIT IDE WORKBENCH + FORECASTMANIFOLDCANVAS ────── */}
          {activeTab === 'playground' && (
            <div className="trata-box-container">
              <div className="trata-box group overflow-hidden">
                {/* Mac Chrome Workbench Controls */}
                <div className="px-4 sm:px-5 py-3 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-2 select-none mr-1" aria-hidden="true">
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 group-hover:bg-[#FF5F56] group-hover:border-[#E0443E]" />
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 delay-[35ms] group-hover:bg-[#FFBD2E] group-hover:border-[#DEA123]" />
                      <span className="w-3 h-3 rounded-full bg-slate-300/85 border border-slate-300 transition-all duration-200 delay-[70ms] group-hover:bg-[#27C93F] group-hover:border-[#1AAB29]" />
                    </div>

                    <select
                      value={pgEndpoint}
                      onChange={(e) => setPgEndpoint(e.target.value as PlaygroundEndpoint)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-[11px] font-semibold text-slate-900"
                    >
                      <option value="/v1/forecast">POST /v1/forecast</option>
                      <option value="/v1/detect/anomalies">POST /v1/detect/anomalies</option>
                      <option value="/v1/detect/changepoints">POST /v1/detect/changepoints</option>
                      <option value="/v1/backtest">POST /v1/backtest</option>
                    </select>

                    <select
                      value={pgModel}
                      disabled={pgEndpoint === '/v1/detect/anomalies' || pgEndpoint === '/v1/detect/changepoints'}
                      onChange={(e) => setPgModel(e.target.value as ModelType)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-[11px] text-slate-700 disabled:opacity-45"
                    >
                      {MODEL_OPTIONS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>

                    <select
                      value={pgPreset}
                      onChange={(e) => setPgPreset(e.target.value as PresetKind)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-[11px] text-slate-700"
                    >
                      <option value="seasonal">Seasonal 45d</option>
                      <option value="break">Regime Break</option>
                      <option value="spikes">+4σ Spikes</option>
                      <option value="equity">Equity Drift</option>
                    </select>

                    <select
                      value={pgHorizon}
                      onChange={(e) => setPgHorizon(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-[11px] text-slate-700"
                    >
                      <option value={7}>7d horizon</option>
                      <option value={14}>14d horizon</option>
                      <option value={30}>30d horizon</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleQuickTestApi()}
                    className="krama-shimmer-btn inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{busy ? 'Executing…' : 'Execute Live Request'}</span>
                  </button>
                </div>

                {/* Split Code + Live Visualizer Pane */}
                <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#EAEAEA]">
                  {/* Dark Obsidian Request Code Pane */}
                  <div className="lg:col-span-5 bg-[#0B0F17] text-slate-100 flex flex-col justify-between min-h-[390px]">
                    <div>
                      <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-1 bg-white/5 p-0.5 rounded-lg border border-white/10 font-mono text-[11px]">
                          {(['curl', 'python', 'node'] as CodeLang[]).map((lang) => (
                            <button
                              key={lang}
                              type="button"
                              onClick={() => setCodeLang(lang)}
                              className={`px-2.5 py-1 rounded-md uppercase cursor-pointer transition ${
                                codeLang === lang ? 'bg-white text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              {lang}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy('snippet', snippets[codeLang])}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 font-mono text-[11px] text-slate-200 cursor-pointer"
                        >
                          {copiedId === 'snippet' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedId === 'snippet' ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>

                      <pre className="p-4 font-mono text-[11.5px] leading-relaxed overflow-x-auto text-slate-200 max-h-[380px]">
                        {snippets[codeLang]}
                      </pre>
                    </div>

                    <div className="px-4 py-2.5 border-t border-white/10 flex items-center justify-between font-mono text-[10.5px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Authenticated via X-API-Key</span>
                      </span>
                      <span>TLS 1.3</span>
                    </div>
                  </div>

                  {/* Crisp White Response Visualizer Pane */}
                  <div className="lg:col-span-7 bg-white flex flex-col justify-between min-h-[390px]">
                    {canvasSeries.length > 0 && !showRawJson ? (
                      <div className="flex-1 flex flex-col justify-between">
                        <div className="px-5 py-2.5 border-b border-[#EAEAEA] flex items-center justify-between font-mono text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>200 OK · Live Edge Trajectory ({pgModel})</span>
                          </span>
                          <div className="flex items-center gap-3">
                            {testLatency !== null && <span className="text-slate-500">{testLatency} ms</span>}
                            <button
                              type="button"
                              onClick={() => setShowRawJson(true)}
                              className="px-2.5 py-1 rounded border border-slate-200 hover:border-slate-400 text-slate-700 cursor-pointer"
                            >
                              View JSON
                            </button>
                          </div>
                        </div>

                        <ForecastManifoldCanvas
                          series={canvasSeries}
                          historyCount={Math.min(30, testForecast?.history.length ?? 30)}
                          mode="KRAMA"
                          shockActive={pgPreset === 'spikes'}
                          breakActive={Boolean(testForecast?.changepoints.length)}
                          scenarioTitle={`LIVE EDGE RESPONSE · ${pgModel.toUpperCase()}`}
                          hoveredIdx={hoveredIdx}
                          onHoverIdx={setHoveredIdx}
                        />
                      </div>
                    ) : testResult ? (
                      <div className="flex-1 flex flex-col">
                        <div className="px-5 py-2.5 border-b border-[#EAEAEA] flex items-center justify-between font-mono text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>200 OK · JSON Telemetry</span>
                          </span>
                          <div className="flex items-center gap-3">
                            {testLatency !== null && <span className="text-slate-500">{testLatency} ms</span>}
                            {canvasSeries.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setShowRawJson(false)}
                                className="px-2.5 py-1 rounded border border-slate-200 hover:border-slate-400 text-slate-700 cursor-pointer"
                              >
                                View Trajectory Chart
                              </button>
                            )}
                          </div>
                        </div>
                        <pre className="p-5 font-mono text-[11.5px] text-slate-800 overflow-auto max-h-[350px] leading-relaxed">
                          {testResult}
                        </pre>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-4">
                        <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center">
                          <Play className="w-4 h-4 text-slate-700 ml-0.5" />
                        </div>
                        <div className="max-w-sm space-y-1.5">
                          <h3 className="font-sans font-bold text-base text-slate-950">Ready for Live Edge Verification</h3>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Click <strong>Execute Live Request</strong> above to send this payload to{' '}
                            <code className="font-mono text-slate-800">{pgEndpoint}</code> and inspect live predictions, conformal bounds, and JSON telemetry.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 3: REST SURFACE & TAMPER-EVIDENT AUDIT ─────────────── */}
          {activeTab === 'endpoints' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 trata-box-container flex flex-col">
                <div className="trata-box overflow-hidden flex-1 flex flex-col">
                  <div className="px-6 py-4 border-b border-[#EAEAEA] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-950">
                      OpenAPI v1.1.0 Surface
                    </span>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <a
                        href={`${baseUrl}/docs`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:border-slate-400 text-slate-800 font-semibold"
                      >
                        Swagger /docs ↗
                      </a>
                      <a
                        href={`${baseUrl}/openapi.json`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:border-slate-400 text-slate-600"
                      >
                        openapi.json
                      </a>
                    </div>
                  </div>

                  <div className="px-6 py-3 border-b border-[#EAEAEA] bg-white">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={endpointFilter}
                        onChange={(e) => setEndpointFilter(e.target.value)}
                        placeholder="Filter routes (e.g. forecast, rotate, billing)..."
                        className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 font-mono text-xs focus:outline-none focus:border-slate-950"
                      />
                    </div>
                  </div>

                  <div className="divide-y divide-[#F0F0F0] text-xs bg-white flex-1">
                    {filteredEndpoints.map((ep) => (
                      <div key={ep.path} className="px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 hover:bg-[#FAFAFA]">
                        <div className="font-mono font-semibold text-slate-900 shrink-0">
                          <span className="inline-block min-w-[74px] text-[10px] font-bold uppercase text-emerald-700">
                            {ep.method}
                          </span>
                          <span>{ep.path}</span>
                        </div>
                        <span className="text-slate-500 text-[12px]">{ep.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 trata-box-container flex flex-col">
                <div className="trata-box overflow-hidden flex-1 flex flex-col justify-between bg-white">
                  <div>
                    <div className="px-6 py-4 border-b border-[#EAEAEA] bg-[#FAFBFD] flex items-center justify-between">
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-950">
                        SHA-256 Audit Ledger
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 font-mono text-[10.5px] font-bold text-emerald-700">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {auditInfo.chain_valid ? 'VERIFIED' : 'CHECK'}
                      </span>
                    </div>

                    {auditInfo.entries.length === 0 ? (
                      <p className="p-6 text-xs text-slate-500">
                        Execute a live call in the Playground or authenticate with your API key to inspect cryptographically chained events.
                      </p>
                    ) : (
                      <div className="max-h-[430px] overflow-y-auto divide-y divide-[#F0F0F0] font-mono text-[11px]">
                        {auditInfo.entries.slice(0, 15).map((e) => (
                          <div key={e.seq} className="px-6 py-3 space-y-0.5 hover:bg-[#FAFAFA]">
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-slate-950 truncate">
                                #{e.seq} {e.action}
                              </strong>
                              <span className="text-slate-400 shrink-0">{e.entry_hash.slice(0, 12)}…</span>
                            </div>
                            <div className="text-[10.5px] text-slate-500 flex justify-between">
                              <span>{e.actor}</span>
                              <span>{formatShortDate(e.created_at)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="px-6 py-3.5 border-t border-[#EAEAEA] bg-[#FAFBFD] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5" /> Datasets &amp; models
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handlePurgeData()}
                      className="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:border-rose-300 hover:text-rose-700 font-mono text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Purge Stored Data
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 4: CALM 2-COLUMN BILLING & SECURITY (MATCHING PRICING) ─ */}
          {activeTab === 'security' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="trata-box-container flex flex-col">
                <div className="trata-box p-7 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-sans font-bold text-lg text-slate-950">Plan &amp; Billing Controls</h2>
                      <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold bg-slate-950 text-white">
                        {activePlan === 'pro' ? 'KRAMA PRO' : 'KRAMA OPEN'}
                      </span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Workspace Email</span>
                        <span className="font-mono font-semibold text-slate-900">{session.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Verification</span>
                        {me?.email_verified ? (
                          <span className="font-mono font-semibold text-emerald-700">Verified</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleResendVerification()}
                            className="font-mono font-semibold text-amber-700 hover:underline cursor-pointer"
                          >
                            Resend Code →
                          </button>
                        )}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Billing Status</span>
                        <span className="font-mono font-semibold text-slate-900 uppercase">
                          {billingStatus?.billing_status || 'active'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {activePlan !== 'pro' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpgradePlan('pro')}
                          className="krama-shimmer-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Upgrade to Pro ($3 / ₹250 mo)</span>
                        </button>
                      )}
                      {billingStatus?.portal_available && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleOpenBillingPortal()}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-sans text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Stripe Portal</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <form onSubmit={handleChangePassword} className="pt-6 border-t border-slate-100 space-y-3">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-slate-700" />
                      <h3 className="font-sans font-bold text-sm text-slate-950">Rotate Account Password</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                      className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-400 font-sans text-xs font-semibold text-slate-900 cursor-pointer disabled:opacity-50"
                    >
                      Update Password
                    </button>
                  </form>
                </div>
              </div>

              <div className="trata-box-container flex flex-col">
                <div className="trata-box p-7 sm:p-8 flex-1 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-600" />
                      <h2 className="font-sans font-bold text-lg text-slate-950">Edge Security Guarantees</h2>
                    </div>

                    <ul className="divide-y divide-[#F0F0F0] text-xs">
                      {[
                        ['Strict Transport Security', 'TLS 1.3 with HSTS + X-Frame-Options: DENY across all routes.'],
                        ['Hashed API Credentials', 'Keys stored as SHA-256 digests with optional TTL & atomic rotation.'],
                        ['Abuse & Brute-Force Guard', 'PBKDF2-100k hashes, IP limits, and 5-attempt OTP lockouts.'],
                        ['Webhook Replay Defense', 'Stripe HMAC signatures validated within a 300s replay window.'],
                      ].map(([title, desc]) => (
                        <li key={title} className="py-3 flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold text-slate-950">{title}</div>
                            <div className="text-slate-500 mt-0.5">{desc}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <form onSubmit={handleDeleteTenant} className="pt-6 border-t border-rose-100 space-y-3">
                    <div className="flex items-center gap-2 text-rose-700">
                      <AlertTriangle className="w-4 h-4" />
                      <h3 className="font-sans font-bold text-sm">Delete Account Permanently</h3>
                    </div>
                    <p className="text-xs text-slate-600">
                      Erases your tenant, API keys, datasets, models, and audit logs. Type{' '}
                      <strong className="font-mono text-rose-700">DELETE</strong> to confirm.
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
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
                        Delete Workspace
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
