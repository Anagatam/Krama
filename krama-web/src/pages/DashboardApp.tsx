import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  MailWarning,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react';
import { AuditEntry, AuthSession, generatePresetCSV, parseCSV } from '../data/kramaData';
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
  revoked: boolean;
}

type CodeLang = 'curl' | 'python' | 'node';

const API_ENDPOINTS = [
  { method: 'POST', path: '/v1/forecast', desc: 'Calibrated forecast with changepoints, seasonality & conformal bounds' },
  { method: 'POST', path: '/v1/global/forecast', desc: 'Batch multi-series forecasting across dozens of SKUs/tickers' },
  { method: 'POST', path: '/v1/hierarchical/forecast', desc: 'Coherent hierarchical forecasts with bottom-up / MinT rollups' },
  { method: 'POST', path: '/v1/backtest', desc: 'Multi-fold rolling/expanding validation with per-horizon metrics' },
  { method: 'POST', path: '/v1/detect/anomalies', desc: 'Residual MAD z-score outlier & spike detection' },
  { method: 'POST', path: '/v1/detect/changepoints', desc: 'Binary-segmentation / BIC structural regime break detector' },
  { method: 'POST', path: '/v1/models/train', desc: 'Persist trained model artifact for `/v1/models/{id}/predict`' },
  { method: 'GET / POST', path: '/v1/datasets', desc: 'Store and retrieve validated JSON time-series datasets' },
  { method: 'GET', path: '/v1/usage', desc: 'Real-time monthly forecast quota and rate-limit status' },
  { method: 'GET / POST', path: '/v1/billing/portal', desc: 'Stripe billing status & self-serve customer portal session' },
  { method: 'POST / DEL', path: '/v1/auth/change-password', desc: 'Password rotation & permanent DELETE /v1/tenant account removal' },
  { method: 'GET', path: '/v1/audit', desc: 'Tamper-evident SHA-256 hash-chained workspace audit log' },
];

export const DashboardApp: React.FC<DashboardAppProps> = ({
  session,
  onSignOut,
  onExitToPublic,
}) => {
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
  const [mintedSecret, setMintedSecret] = useState<string | null>(null);
  const [auditInfo, setAuditInfo] = useState<{ chain_valid: boolean; entries: AuditEntry[] }>({
    chain_valid: true,
    entries: [],
  });

  const [codeLang, setCodeLang] = useState<CodeLang>('curl');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testLatency, setTestLatency] = useState<number | null>(null);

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

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>(
    session.isDemo
      ? 'Browser Sandbox Mode (Local Preview)'
      : 'Live API Connected · krama.anagatam.workers.dev'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activePlan = (usage?.plan as AuthSession['plan'] | undefined) ?? session.plan;
  const baseUrl = getApiBaseUrl() || 'https://krama.anagatam.workers.dev';
  const forecastEndpoint = getApiBaseUrl()
    ? apiUrl('/v1/forecast')
    : 'https://krama.anagatam.workers.dev/v1/forecast';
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
        apiCall('/v1/audit?limit=15'),
        session.role === 'admin' ? apiCall('/v1/api-keys').catch(() => []) : Promise.resolve([]),
        !session.isDemo ? apiCall('/v1/auth/me').catch(() => null) : Promise.resolve(null),
        !session.isDemo ? apiCall('/v1/billing/status').catch(() => null) : Promise.resolve(null),
      ]);
      setUsage(u);
      setAuditInfo({ chain_valid: au.chain_valid, entries: au.entries.slice().reverse() });
      setApiKeys(ks);
      if (meRes) setMe(meRes);
      if (bilRes) setBillingStatus(bilRes);
    } catch (err) {
      setNotice(`Sync warning: ${(err as Error).message}`);
    }
  }, [apiCall, session.isDemo, session.role]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleMintKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setBusy(true);
    try {
      const rec = await apiCall('/v1/api-keys', 'POST', {
        name: newKeyName.trim(),
        role: newKeyRole,
      });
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
        res.dev_verification_code
          ? `Verification code sent (sandbox code: ${res.dev_verification_code})`
          : res.message || 'Verification code sent to your email.'
      );
    } catch (err) {
      setNotice(`Verification resend: ${(err as Error).message}`);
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
      const sample = parseCSV(generatePresetCSV('seasonal', 30));
      const res = await apiCall('/v1/forecast', 'POST', {
        periods: 7,
        data: sample,
        config: { model_type: 'krama', robust: true, interval_width: 0.9 },
      });
      const elapsed = Math.round(performance.now() - started);
      setTestLatency(elapsed);
      setTestResult(
        JSON.stringify(
          {
            model_type: res.model_type,
            n_observations: res.n_observations,
            n_forecast: res.n_forecast,
            fit_time_ms: res.fit_time_ms,
            sample_predictions: (res.forecast ?? []).slice(0, 3),
          },
          null,
          2
        )
      );
      setNotice(`API test succeeded (200 OK · ${elapsed} ms)`);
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

  const snippets: Record<CodeLang, string> = {
    curl: `curl -X POST ${forecastEndpoint} \\
  -H "X-API-Key: ${displayKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "periods": 14,
    "data": [
      {"ds": "2026-01-01", "y": 102.4},
      {"ds": "2026-01-02", "y": 108.1},
      {"ds": "2026-01-03", "y": 115.6}
    ],
    "config": {"model_type": "krama", "robust": true, "interval_width": 0.9}
  }'`,
    python: `# pip install krama-forecast
from krama import KramaClient

client = KramaClient(
    base_url="${baseUrl}",
    api_key="${displayKey}",
)
result = client.forecast(
    data=[
        {"ds": "2026-01-01", "y": 102.4},
        {"ds": "2026-01-02", "y": 108.1},
        {"ds": "2026-01-03", "y": 115.6},
    ],
    periods=14,
    model_type="krama",
    robust=True,
    interval_width=0.9,
)
print(result["forecast"])`,
    node: `const res = await fetch("${forecastEndpoint}", {
  method: "POST",
  headers: {
    "X-API-Key": "${displayKey}",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    periods: 14,
    data: [
      { ds: "2026-01-01", y: 102.4 },
      { ds: "2026-01-02", y: 108.1 },
      { ds: "2026-01-03", y: 115.6 },
    ],
    config: { model_type: "krama", robust: true, interval_width: 0.9 },
  }),
});
const data = await res.json();
console.log(data.forecast);`,
  };

  const quotaUsed = usage?.forecasts_used ?? 0;
  const quotaMax = usage?.monthly_limit ?? (activePlan === 'pro' ? 25000 : 500);
  const quotaPct = Math.min(100, Math.round((quotaUsed / Math.max(1, quotaMax)) * 100));

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111111] flex flex-col">
      {/* Clean Minimal Top Header */}
      <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitToPublic}
            className="font-sans font-extrabold text-xl tracking-[-0.04em] text-slate-950 cursor-pointer"
          >
            krama<span className="text-slate-400">.</span>
          </button>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 font-mono text-[10px] font-semibold text-slate-700">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                session.isDemo ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'
              }`}
            />
            {session.isDemo ? 'SANDBOX' : 'API PORTAL'}
          </span>
          <span className="hidden md:inline font-mono text-xs text-slate-500">
            {session.email}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 font-mono text-[11px] text-slate-600 max-w-[360px] truncate">
            <Activity className="w-3 h-3 text-emerald-600 shrink-0" />
            <span className="truncate">{notice}</span>
          </span>

          <button
            type="button"
            onClick={() => void refreshAll()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200 bg-white hover:border-slate-300 font-sans text-xs font-medium text-slate-600 cursor-pointer"
            title="Refresh account usage & keys"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:border-slate-300 font-sans text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Focused Single-Column API Developer Portal */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Intro Strip */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-sans font-bold text-2xl sm:text-3xl tracking-[-0.03em] text-slate-950">
              Developer API Portal
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Create your API key, manage your <strong className="text-slate-800">Open (Free)</strong> or{' '}
              <strong className="text-slate-800">Pro</strong> plan, and integrate Krama in 60 seconds.
            </p>
          </div>
          <div className="font-mono text-xs px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600">
            Base URL: <strong className="text-slate-950">{baseUrl}</strong>
          </div>
        </div>

        {/* 1. PLAN, USAGE QUOTA & PAYMENT */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Usage Card */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-950 text-white">
                    {activePlan === 'pro' ? 'KRAMA PRO' : 'KRAMA OPEN · FREE'}
                  </span>
                  {me?.email_verified ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <MailCheck className="w-3 h-3" /> Verified
                    </span>
                  ) : me ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleResendVerification()}
                      className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                    >
                      <MailWarning className="w-3 h-3" /> Unverified · Resend Code
                    </button>
                  ) : null}
                  {billingStatus?.billing_status && billingStatus.billing_status !== 'active' && (
                    <span className="font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 uppercase">
                      Billing: {billingStatus.billing_status}
                    </span>
                  )}
                  <span className="font-mono text-xs text-slate-400">Tenant {session.tenantId}</span>
                </div>
                <h2 className="font-sans font-bold text-xl text-slate-950 mt-2">
                  {quotaUsed.toLocaleString()} / {quotaMax.toLocaleString()} forecasts used this month
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rate limit: <strong>{usage?.rate_limit_per_minute ?? 60} req/min</strong> · Saved models:{' '}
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
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50 shadow-sm transition"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{busy ? 'Opening Checkout…' : 'Upgrade to Pro ($3 / ₹250 mo)'}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 font-mono text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Pro Active</span>
                  </span>
                )}
                {billingStatus?.portal_available && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleOpenBillingPortal()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:border-slate-400 font-sans text-xs font-semibold text-slate-800 cursor-pointer disabled:opacity-50 transition"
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

          {/* Tier Comparison Summary Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-3">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Plan Limits
            </div>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="font-bold text-slate-950 flex items-center justify-between">
                  <span>Krama Open</span>
                  <span className="font-mono text-emerald-700">$0 / mo</span>
                </div>
                <div className="text-slate-500 mt-1">
                  500 forecasts/mo · 60 req/min · All `/v1/*` APIs
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 text-white">
                <div className="font-bold flex items-center justify-between">
                  <span>Krama Pro</span>
                  <span className="font-mono text-emerald-400">$3 (₹250) / mo</span>
                </div>
                <div className="text-slate-300 mt-1">
                  25,000 forecasts/mo · 300 req/min · Stripe Billing
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. API KEYS */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4 text-slate-900" />
              </div>
              <div>
                <h2 className="font-sans font-bold text-lg text-slate-950">API Keys</h2>
                <p className="text-xs text-slate-500">
                  Pass your secret in the <code className="font-mono text-slate-800">X-API-Key</code> header on any request.
                </p>
              </div>
            </div>

            <form onSubmit={handleMintKey} className="flex flex-wrap items-center gap-2">
              <input
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Key name (e.g. prod-backend)"
                className="px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs focus:outline-none focus:border-slate-950"
              />
              <select
                value={newKeyRole}
                onChange={(e) => setNewKeyRole(e.target.value as 'analyst' | 'admin' | 'viewer')}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs"
              >
                <option value="analyst">analyst</option>
                <option value="admin">admin</option>
                <option value="viewer">viewer</option>
              </select>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                + Create Key
              </button>
            </form>
          </div>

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
                <div key={k.key_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <strong className="text-slate-950">{k.name}</strong>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{k.key_prefix}…</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">{k.role}</span>
                    {k.revoked && (
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">REVOKED</span>
                    )}
                  </div>
                  {!k.revoked && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRevokeKey(k.key_id)}
                      className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Revoke</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        {/* 3. QUICKSTART CODE + 1-CLICK API TEST */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                <Terminal className="w-4 h-4 text-slate-900" />
              </div>
              <div>
                <h2 className="font-sans font-bold text-lg text-slate-950">Quickstart &amp; Live API Test</h2>
                <p className="text-xs text-slate-500">
                  Copy into your backend or test your key live against <code className="font-mono">/v1/forecast</code> right now.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="p-1 rounded-xl bg-slate-100 inline-flex gap-1">
                {(['curl', 'python', 'node'] as CodeLang[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setCodeLang(lang)}
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-semibold uppercase cursor-pointer transition ${
                      codeLang === lang ? 'bg-slate-950 text-white' : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleCopy('snippet', snippets[codeLang])}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 font-mono text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {copiedId === 'snippet' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'snippet' ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleQuickTestApi()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                <span>{busy ? 'Testing…' : 'Test API Call'}</span>
              </button>
            </div>
          </div>

          <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 font-mono text-[11.5px] overflow-x-auto leading-relaxed">
            {snippets[codeLang]}
          </pre>

          {testResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-xs font-bold text-emerald-800">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Live Response (`200 OK`)</span>
                </span>
                {testLatency !== null && <span>{testLatency} ms</span>}
              </div>
              <pre className="font-mono text-[11px] text-slate-800 overflow-x-auto leading-relaxed">
                {testResult}
              </pre>
            </div>
          )}
        </section>

        {/* 4. AVAILABLE REST ENDPOINTS + AUDIT TRAIL */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-sans font-bold text-base text-slate-950">Available Endpoints</h2>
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
            <div className="divide-y divide-slate-100 text-xs">
              {API_ENDPOINTS.map((ep) => (
                <div key={ep.path} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                  <div className="font-mono font-semibold text-slate-900 shrink-0">
                    <span className="inline-block min-w-[68px] text-[10px] font-bold uppercase text-emerald-700">
                      {ep.method}
                    </span>
                    <span>{ep.path}</span>
                  </div>
                  <span className="text-slate-500 text-[11.5px]">{ep.desc}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-sans font-bold text-base text-slate-950">Recent API Audit</h2>
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                {auditInfo.chain_valid ? 'VERIFIED' : 'CHECK'}
              </span>
            </div>
            {auditInfo.entries.length === 0 ? (
              <p className="text-xs text-slate-500">
                Click <strong>Test API Call</strong> or make a request with your API key to log signed events here.
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 font-mono text-[11px]">
                {auditInfo.entries.slice(0, 8).map((e) => (
                  <div key={e.seq} className="py-2 flex items-center justify-between gap-2">
                    <div className="truncate">
                      <strong className="text-slate-900">#{e.seq} {e.action}</strong>
                    </div>
                    <span className="text-slate-400 shrink-0">{e.entry_hash.slice(0, 12)}…</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. ACCOUNT SECURITY & DANGER ZONE */}
        {!session.isDemo && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={handleChangePassword}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
            >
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
                className="px-4 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Update Password
              </button>
            </form>

            <form
              onSubmit={handleDeleteTenant}
              className="bg-white rounded-2xl border border-rose-200 p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-rose-700">
                <AlertTriangle className="w-4 h-4" />
                <h2 className="font-sans font-bold text-base">Delete Account & Data</h2>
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
                  className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  Delete Account Permanently
                </button>
              </div>
            </form>
          </section>
        )}
      </main>
    </div>
  );
};
