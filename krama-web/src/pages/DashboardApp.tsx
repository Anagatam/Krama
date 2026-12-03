import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  KeyRound,
  LogOut,
  MailCheck,
  MailWarning,
  Play,
  Terminal,
  Trash2,
} from 'lucide-react';
import { AnimatedGridCubes } from '../components/AnimatedGridCubes';
import { SectionStatusLight } from '../components/SectionStatusLight';
import { AuthSession, generatePresetCSV, parseCSV } from '../data/kramaData';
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
  revoked: boolean;
}

type CodeLang = 'curl' | 'python' | 'node';

const CORE_ENDPOINTS = [
  'POST /v1/forecast',
  'POST /v1/global/forecast',
  'POST /v1/hierarchical/forecast',
  'POST /v1/backtest',
  'POST /v1/detect/anomalies',
  'POST /v1/detect/changepoints',
  'POST /v1/models/train',
  'GET /v1/usage',
];

export const DashboardApp: React.FC<DashboardAppProps> = ({
  session,
  onSignOut,
  onExitToPublic,
}) => {
  const [usage, setUsage] = useState<{
    forecasts_used: number;
    monthly_limit: number;
    rate_limit_per_minute: number;
    plan?: string;
  } | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [newKeyName, setNewKeyName] = useState('production');
  const [newKeyRole, setNewKeyRole] = useState<'analyst' | 'admin' | 'viewer'>('analyst');
  const [mintedSecret, setMintedSecret] = useState<string | null>(null);

  const [me, setMe] = useState<{ email_verified?: boolean } | null>(null);
  const [billingStatus, setBillingStatus] = useState<{
    billing_status?: string;
    portal_available?: boolean;
  } | null>(null);

  const [codeLang, setCodeLang] = useState<CodeLang>('curl');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testLatency, setTestLatency] = useState<number | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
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
      const [u, ks, meRes, bilRes] = await Promise.all([
        apiCall('/v1/usage'),
        session.role === 'admin' ? apiCall('/v1/api-keys').catch(() => []) : Promise.resolve([]),
        apiCall('/v1/auth/me').catch(() => null),
        apiCall('/v1/billing/status').catch(() => null),
      ]);
      setUsage(u);
      setApiKeys(ks);
      if (meRes) setMe(meRes);
      if (bilRes) setBillingStatus(bilRes);
    } catch (err) {
      setNotice((err as Error).message);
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
      const rec = await apiCall('/v1/api-keys', 'POST', {
        name: newKeyName.trim(),
        role: newKeyRole,
      });
      setMintedSecret(rec.api_key);
      setNewKeyName('');
      setNotice(`Created ${rec.role} key "${rec.name}"`);
      await refreshAll();
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    setBusy(true);
    try {
      await apiCall(`/v1/api-keys/${keyId}`, 'DELETE');
      setNotice(`Revoked key ${keyId}`);
      await refreshAll();
    } catch (err) {
      setNotice((err as Error).message);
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
      setNotice(res.message || 'Billing portal ready.');
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!session.email) return;
    setBusy(true);
    try {
      const res = await apiCall('/v1/auth/resend-verification', 'POST', { email: session.email });
      setNotice(res.preview_code ? `Verification code: ${res.preview_code}` : res.message || 'Verification sent.');
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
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
            n_forecast: res.n_forecast,
            fit_time_ms: res.fit_time_ms,
            forecast: (res.forecast ?? []).slice(0, 3),
          },
          null,
          2
        )
      );
      setNotice(`POST /v1/forecast · 200 OK (${elapsed} ms)`);
      await refreshAll();
    } catch (err) {
      setNotice(`Test failed: ${(err as Error).message}`);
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
      setNotice(res.message || 'Password updated.');
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setBusy(true);
    try {
      await apiCall('/v1/tenant', 'DELETE');
      onSignOut();
    } catch (err) {
      setNotice((err as Error).message);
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
res = client.forecast(
    data=[
        {"ds": "2026-01-01", "y": 102.4},
        {"ds": "2026-01-02", "y": 108.1},
        {"ds": "2026-01-03", "y": 115.6},
    ],
    periods=14,
    model_type="krama",
)
print(res["forecast"])`,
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
console.log(await res.json());`,
  };

  const quotaUsed = usage?.forecasts_used ?? 0;
  const quotaMax = usage?.monthly_limit ?? (activePlan === 'pro' ? 25000 : 500);
  const quotaPct = Math.min(100, Math.round((quotaUsed / Math.max(1, quotaMax)) * 100));

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#111111] flex flex-col">
      {/* Minimal Header matching Homepage Navbar */}
      <header className="h-16 bg-[#FAF7F0]/95 backdrop-blur border-b border-slate-200/80 px-5 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-40">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExitToPublic}
            className="font-sans font-extrabold text-xl tracking-[-0.04em] text-slate-950 cursor-pointer shrink-0"
          >
            krama<span className="text-slate-400">.</span>
          </button>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="hidden sm:inline font-mono text-xs text-slate-500 truncate">{session.email}</span>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 font-sans text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </header>

      {/* Compact Homepage-Style Hero Band */}
      <section className="relative border-b border-dotted border-black/15 bg-[#FAF7F0] overflow-hidden">
        <AnimatedGridCubes />
        <div className="animate-glow-breathe absolute inset-x-0 top-0 h-[240px] pointer-events-none bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(79,70,229,0.06),transparent_70%)]" />

        <div className="relative max-w-5xl mx-auto px-6 sm:px-8 py-10 sm:py-12 z-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200/90 text-[11px] font-mono uppercase tracking-wider text-slate-600 mb-3.5">
              <SectionStatusLight />
              <span>Developer API Portal</span>
            </div>
            <h1 className="font-sans font-bold text-3xl sm:text-4xl tracking-[-0.035em] text-slate-900 leading-[1.08]">
              Your API Keys &amp; Quickstart
            </h1>
            <p className="text-[15px] text-slate-600 mt-1.5">
              Call any Krama model over HTTPS using <code className="font-mono text-slate-900">X-API-Key</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy('baseUrl', baseUrl)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-[12px] font-mono text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 hover:bg-white transition-all cursor-pointer"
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
              <span>API Docs</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>
        </div>
      </section>

      {/* Clean Single-Page Workspace Stage */}
      <main className="flex-1 bg-[#F4EFE4] py-10">
        <div className="max-w-5xl w-full mx-auto px-6 sm:px-8 space-y-7">
          {notice && (
            <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-700 flex items-center justify-between gap-3">
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* 1. PLAN & API KEYS */}
          <div className="trata-box-container">
            <div className="trata-box group overflow-hidden bg-[#FFFDF8]">
              <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 select-none" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 transition-colors group-hover:bg-[#FF5F56]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 transition-colors group-hover:bg-[#FFBD2E]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 transition-colors group-hover:bg-[#27C93F]" />
                  </div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    {activePlan === 'pro' ? 'Krama Pro · 25,000/mo' : 'Krama Open · Free (500/mo)'}
                  </span>
                  {me?.email_verified ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700">
                      <MailCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  ) : me ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleResendVerification()}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-700 hover:underline cursor-pointer"
                    >
                      <MailWarning className="w-3.5 h-3.5" /> Verify Email
                    </button>
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  {activePlan !== 'pro' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleUpgradePlan('pro')}
                      className="krama-shimmer-btn inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Upgrade to Pro ($3 / ₹250 mo)</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 font-mono text-[11px] font-semibold text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Pro Active
                    </span>
                  )}
                  {billingStatus?.portal_available && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleOpenBillingPortal()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-sans text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Billing</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-5">
                {/* Compact Usage Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EAEAEA]">
                  <div className="font-mono text-xs text-slate-600">
                    <strong className="text-slate-950">{quotaUsed.toLocaleString()}</strong> / {quotaMax.toLocaleString()} forecasts used ·{' '}
                    <strong className="text-slate-950">{usage?.rate_limit_per_minute ?? 60}</strong> req/min
                  </div>
                  <div className="w-full sm:w-56 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.max(3, quotaPct)}%` }} />
                  </div>
                </div>

                {/* Mint Key Form */}
                <form onSubmit={handleMintKey} className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 min-w-[190px] max-w-xs">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      placeholder="Key name (e.g. prod-api)"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 font-mono text-xs focus:outline-none focus:border-slate-950"
                    />
                  </div>
                  <select
                    value={newKeyRole}
                    onChange={(e) => setNewKeyRole(e.target.value as 'analyst' | 'admin' | 'viewer')}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-700"
                  >
                    <option value="analyst">analyst</option>
                    <option value="admin">admin</option>
                    <option value="viewer">viewer</option>
                  </select>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    + Create API Key
                  </button>
                </form>

                {mintedSecret && (
                  <div className="p-3.5 rounded-xl bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3">
                    <div className="font-mono text-xs space-x-2">
                      <span className="text-emerald-400 font-bold uppercase text-[10.5px]">Copy Key (Shown Once):</span>
                      <code className="px-2 py-0.5 rounded bg-white/10 border border-white/15 select-all">{mintedSecret}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('secret', mintedSecret)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white text-slate-950 font-mono text-[11px] font-semibold cursor-pointer"
                    >
                      {copiedId === 'secret' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === 'secret' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}

                {/* Minimal Key Table */}
                <div className="divide-y divide-[#F0F0F0] font-mono text-xs">
                  {apiKeys.length === 0 ? (
                    <div className="py-3 text-slate-500">
                      {session.role === 'admin' ? 'No API keys yet — create one above.' : 'Keys managed by workspace admin.'}
                    </div>
                  ) : (
                    apiKeys.map((k) => (
                      <div key={k.key_id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <strong className="text-slate-950">{k.name}</strong>
                          <span className="text-slate-500">{k.key_prefix}…</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px]">{k.role}</span>
                          {k.revoked && (
                            <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[10.5px]">REVOKED</span>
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
              </div>
            </div>
          </div>

          {/* 2. QUICKSTART CODE & LIVE TEST */}
          <div className="trata-box-container">
            <div className="trata-box overflow-hidden bg-[#FFFDF8]">
              <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-slate-800">
                  <Terminal className="w-3.5 h-3.5 text-slate-600" />
                  <span>Quickstart Request</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex p-0.5 rounded-lg bg-slate-200/75 border border-slate-200/80 font-mono text-[11px]">
                    {(['curl', 'python', 'node'] as CodeLang[]).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setCodeLang(lang)}
                        className={`px-2.5 py-1 rounded-md uppercase cursor-pointer transition ${
                          codeLang === lang ? 'bg-white text-slate-950 font-semibold shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy('snippet', snippets[codeLang])}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-mono text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    {copiedId === 'snippet' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === 'snippet' ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleQuickTestApi()}
                    className="krama-shimmer-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3 h-3 text-emerald-400" />
                    <span>{busy ? 'Testing…' : 'Test API Call'}</span>
                  </button>
                </div>
              </div>

              <pre className="p-5 bg-[#0B0F17] text-slate-100 font-mono text-[11.5px] overflow-x-auto leading-relaxed">
                {snippets[codeLang]}
              </pre>

              {testResult && (
                <div className="p-5 border-t border-slate-200 bg-emerald-50/40 space-y-2">
                  <div className="flex justify-between font-mono text-[11px] font-bold text-emerald-800">
                    <span>200 OK · Live Response</span>
                    {testLatency !== null && <span>{testLatency} ms</span>}
                  </div>
                  <pre className="font-mono text-[11px] text-slate-800 overflow-x-auto leading-relaxed">{testResult}</pre>
                </div>
              )}

              <div className="px-5 py-3 border-t border-[#EAEAEA] bg-[#FAFBFD] flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-600">
                <span className="text-slate-400 uppercase font-semibold mr-1">Endpoints:</span>
                {CORE_ENDPOINTS.map((ep) => (
                  <span key={ep} className="px-2 py-0.5 rounded bg-white border border-slate-200/80 text-slate-700">
                    {ep}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 3. QUIET ACCOUNT SETTINGS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form onSubmit={handleChangePassword} className="bg-[#FFFDF8] rounded-2xl border border-slate-200/90 p-5 space-y-3">
              <h2 className="font-sans font-bold text-sm text-slate-950">Change Password</h2>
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
                  placeholder="New password (8+ chars)"
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-950"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-1.5 rounded-lg border border-slate-200 hover:border-slate-400 font-sans text-xs font-semibold text-slate-800 cursor-pointer disabled:opacity-50"
              >
                Update Password
              </button>
            </form>

            <form onSubmit={handleDeleteTenant} className="bg-[#FFFDF8] rounded-2xl border border-rose-200/80 p-5 space-y-3">
              <h2 className="font-sans font-bold text-sm text-rose-700">Delete Account</h2>
              <p className="text-xs text-slate-500">
                Permanently deletes your workspace &amp; keys. Type <strong className="font-mono text-rose-700">DELETE</strong> to confirm.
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
                  Delete Account
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
