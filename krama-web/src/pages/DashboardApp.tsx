import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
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
  ShieldAlert,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatedGridCubes } from '../components/AnimatedGridCubes';
import { highlightCodeLine } from '../components/PythonCodeBlock';
import { SectionStatusLight } from '../components/SectionStatusLight';
import { AuthSession, generatePresetCSV, parseCSV } from '../data/kramaData';
import { apiUrl, getApiBaseUrl, safeFetchJson } from '../data/kramaSandboxApi';

interface SavedModelItem {
  model_id: string;
  name: string;
  model_type: string;
  created_at?: string;
}

interface DashboardAppProps {
  session: AuthSession;
  onUpdateSession?: (next: AuthSession) => void;
  onSignOut: () => void;
  onExitToPublic: () => void;
}

interface ApiKeyItem {
  key_id: string;
  name: string;
  role: string;
  key_prefix: string;
  revoked: boolean;
  expires_at?: string | null;
  last_used_at?: string | null;
  created_at?: string | null;
}

type CodeLang = 'curl' | 'python' | 'node';
type EndpointId =
  | 'forecast'
  | 'anomalies'
  | 'changepoints'
  | 'backtest'
  | 'global'
  | 'hierarchical'
  | 'train'
  | 'datasets'
  | 'jobs'
  | 'usage'
  | 'audit';
type KeyRole = 'analyst' | 'admin' | 'viewer';

interface EndpointSpec {
  id: EndpointId;
  label: string;
  method: 'GET' | 'POST';
  path: string;
  summary: string;
  minRole: 'viewer' | 'analyst';
  payloadPreview?: Record<string, unknown>;
}

const PORTAL_ENDPOINTS: EndpointSpec[] = [
  {
    id: 'forecast',
    label: 'Forecast',
    method: 'POST',
    path: '/v1/forecast',
    summary: 'Calibrated forecast with split conformal bounds.',
    minRole: 'analyst',
    payloadPreview: {
      periods: 14,
      data: [
        { ds: '2026-01-01', y: 102.4 },
        { ds: '2026-01-02', y: 108.1 },
        { ds: '2026-01-03', y: 115.6 },
      ],
      config: { model_type: 'krama', robust: true, interval_width: 0.9 },
    },
  },
  {
    id: 'global',
    label: 'Global Batch',
    method: 'POST',
    path: '/v1/global/forecast',
    summary: 'Multi-series batch forecast across related SKUs or tickers.',
    minRole: 'analyst',
    payloadPreview: {
      periods: 7,
      series: {
        sku_a: [
          { ds: '2026-01-01', y: 102.4 },
          { ds: '2026-01-02', y: 108.1 },
        ],
        sku_b: [
          { ds: '2026-01-01', y: 48.2 },
          { ds: '2026-01-02', y: 51.0 },
        ],
      },
    },
  },
  {
    id: 'hierarchical',
    label: 'Hierarchical',
    method: 'POST',
    path: '/v1/hierarchical/forecast',
    summary: 'Coherent MinT bottom-up rollup across hierarchy trees.',
    minRole: 'analyst',
    payloadPreview: {
      method: 'mint',
      periods: 7,
      hierarchy: { Total: ['North', 'South'] },
      bottom_series: {
        North: [
          { ds: '2026-01-01', y: 110.0 },
          { ds: '2026-01-02', y: 114.2 },
        ],
        South: [
          { ds: '2026-01-01', y: 84.0 },
          { ds: '2026-01-02', y: 86.5 },
        ],
      },
    },
  },
  {
    id: 'anomalies',
    label: 'Anomalies',
    method: 'POST',
    path: '/v1/detect/anomalies',
    summary: 'MAD-normalized robust residual outlier scan.',
    minRole: 'analyst',
    payloadPreview: {
      z_threshold: 3.5,
      data: [
        { ds: '2026-01-01', y: 102.4 },
        { ds: '2026-01-02', y: 108.1 },
        { ds: '2026-01-03', y: 282.0 },
      ],
    },
  },
  {
    id: 'changepoints',
    label: 'Changepoints',
    method: 'POST',
    path: '/v1/detect/changepoints',
    summary: 'Structural regime shift and break segmentation.',
    minRole: 'analyst',
    payloadPreview: {
      method: 'pelt',
      penalty: 0.2,
      data: [
        { ds: '2026-01-01', y: 100.0 },
        { ds: '2026-01-02', y: 100.3 },
        { ds: '2026-01-03', y: 100.6 },
      ],
    },
  },
  {
    id: 'backtest',
    label: 'Backtest',
    method: 'POST',
    path: '/v1/backtest',
    summary: 'Expanding cross-validation with MAE, RMSE, MAPE, and coverage.',
    minRole: 'analyst',
    payloadPreview: {
      initial: 20,
      horizon: 7,
      strategy: 'expanding',
      data: [
        { ds: '2026-01-01', y: 102.4 },
        { ds: '2026-01-02', y: 108.1 },
        { ds: '2026-01-03', y: 115.6 },
      ],
      config: { model_type: 'krama' },
    },
  },
  {
    id: 'train',
    label: 'Train Model',
    method: 'POST',
    path: '/v1/models/train',
    summary: 'Train and persist reusable model weights in Cloudflare D1.',
    minRole: 'analyst',
    payloadPreview: {
      name: 'prod-demand-v1',
      data: [
        { ds: '2026-01-01', y: 102.4 },
        { ds: '2026-01-02', y: 108.1 },
      ],
      config: { model_type: 'krama', robust: true },
    },
  },
  {
    id: 'datasets',
    label: 'Save Dataset',
    method: 'POST',
    path: '/v1/datasets',
    summary: 'Persist a JSON time-series dataset in Cloudflare D1 with SHA-256 verification.',
    minRole: 'analyst',
    payloadPreview: {
      name: 'daily-orders-q1.csv',
      data: [
        { ds: '2026-01-01', y: 102.4 },
        { ds: '2026-01-02', y: 108.1 },
        { ds: '2026-01-03', y: 115.6 },
      ],
    },
  },
  {
    id: 'jobs',
    label: 'Async Job',
    method: 'POST',
    path: '/v1/jobs/forecast',
    summary: 'Queue a tracked forecast job and retrieve its job_id and conformal result.',
    minRole: 'analyst',
    payloadPreview: {
      periods: 7,
      data: [
        { ds: '2026-01-01', y: 102.4 },
        { ds: '2026-01-02', y: 108.1 },
        { ds: '2026-01-03', y: 115.6 },
      ],
      config: { model_type: 'krama', robust: true },
    },
  },
  {
    id: 'usage',
    label: 'Usage',
    method: 'GET',
    path: '/v1/usage',
    summary: 'Read monthly forecast consumption, model count, and rate limits.',
    minRole: 'viewer',
  },
  {
    id: 'audit',
    label: 'Audit Ledger',
    method: 'GET',
    path: '/v1/audit',
    summary: 'Verify tamper-evident SHA-256 hash chain entries for your workspace.',
    minRole: 'viewer',
  },
];

const EXPIRY_OPTIONS: Array<{ label: string; days: number | null }> = [
  { label: 'Never', days: null },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: '365d', days: 365 },
];

function formatShortDate(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function buildSnippet(
  spec: EndpointSpec,
  lang: CodeLang,
  baseUrl: string,
  fullEndpointUrl: string,
  displayKey: string
): string {
  if (spec.method === 'GET' || !spec.payloadPreview) {
    if (lang === 'curl') {
      return `curl -X GET ${fullEndpointUrl} \\
  -H "X-API-Key: ${displayKey}"`;
    }
    if (lang === 'python') {
      return `import requests

resp = requests.get(
    "${fullEndpointUrl}",
    headers={"X-API-Key": "${displayKey}"},
    timeout=30,
)
resp.raise_for_status()
print(resp.json())`;
    }
    return `const res = await fetch("${fullEndpointUrl}", {
  method: "GET",
  headers: {
    "X-API-Key": "${displayKey}",
  },
});
const data = await res.json();
console.log(data);`;
  }

  const jsonPayload = JSON.stringify(spec.payloadPreview, null, 2);

  if (lang === 'curl') {
    return `curl -X ${spec.method} ${fullEndpointUrl} \\
  -H "X-API-Key: ${displayKey}" \\
  -H "Content-Type: application/json" \\
  -d '${jsonPayload}'`;
  }

  if (lang === 'python') {
    if (spec.id === 'forecast') {
      return `# pip install krama-forecast
from krama import KramaClient

client = KramaClient(
    base_url="${baseUrl}",
    api_key="${displayKey}",
)
res = client.forecast(
    data=${JSON.stringify(spec.payloadPreview.data, null, 4)},
    periods=14,
    model_type="krama",
)
print(res["forecast"])`;
    }
    return `import requests

resp = requests.post(
    "${fullEndpointUrl}",
    headers={"X-API-Key": "${displayKey}"},
    json=${jsonPayload.replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False')},
    timeout=30,
)
resp.raise_for_status()
print(resp.json())`;
  }

  return `const res = await fetch("${fullEndpointUrl}", {
  method: "${spec.method}",
  headers: {
    "X-API-Key": "${displayKey}",
    "Content-Type": "application/json",
  },
  body: JSON.stringify(${jsonPayload}),
});
const data = await res.json();
console.log(data);`;
}

interface ChartTelemetryState {
  kind: 'forecast' | 'anomalies' | 'changepoints' | 'backtest';
  points: Array<{
    ds: string;
    y?: number;
    yhat?: number;
    yhat_lower?: number;
    yhat_upper?: number;
    isAnomaly?: boolean;
    isBreak?: boolean;
  }>;
  bars?: Array<{ horizon: number; mae: number; coverage: number }>;
}

const ResponseTelemetryChart: React.FC<{ chart: ChartTelemetryState }> = ({ chart }) => {
  if (chart.kind === 'backtest' && chart.bars && chart.bars.length > 0) {
    const maxMae = Math.max(...chart.bars.map((b) => b.mae), 1e-4);
    return (
      <div className="p-3.5 rounded-lg bg-white border border-black/[0.07] space-y-2">
        <div className="flex items-center justify-between font-mono text-[10.5px] text-slate-500">
          <span>HORIZON MAE &amp; CONFORMAL COVERAGE</span>
          <span>Peak MAE: {maxMae.toFixed(2)}</span>
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-24 pt-2">
          {chart.bars.slice(0, 14).map((b) => {
            const pct = Math.max(8, Math.round((b.mae / maxMae) * 100));
            return (
              <div key={b.horizon} className="flex flex-col items-center justify-end h-full gap-1">
                <div className="w-full flex-1 flex items-end">
                  <div
                    className="w-full rounded-t bg-slate-900/85 hover:bg-indigo-600 transition-colors"
                    style={{ height: `${pct}%` }}
                    title={`h+${b.horizon}: MAE=${b.mae.toFixed(2)}, Cov=${Math.round(b.coverage * 100)}%`}
                  />
                </div>
                <span className="font-mono text-[9.5px] text-slate-500 tabular-nums">+{b.horizon}d</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const pts = chart.points;
  if (pts.length < 2) return null;

  const vals: number[] = [];
  for (const p of pts) {
    if (typeof p.y === 'number') vals.push(p.y);
    if (typeof p.yhat === 'number') vals.push(p.yhat);
    if (typeof p.yhat_lower === 'number') vals.push(p.yhat_lower);
    if (typeof p.yhat_upper === 'number') vals.push(p.yhat_upper);
  }
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(maxV - minV, 1e-4);
  const w = 680;
  const h = 148;
  const padX = 12;
  const padY = 14;
  const xAt = (i: number) => padX + (i / Math.max(1, pts.length - 1)) * (w - padX * 2);
  const yAt = (v: number) => h - padY - ((v - minV) / span) * (h - padY * 2);

  const histPts = pts
    .map((p, i) => (typeof p.y === 'number' ? `${xAt(i).toFixed(1)},${yAt(p.y).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ');

  const fcPts = pts
    .map((p, i) => (typeof p.yhat === 'number' ? `${xAt(i).toFixed(1)},${yAt(p.yhat).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ');

  const bandIndices = pts
    .map((p, i) => (typeof p.yhat_lower === 'number' && typeof p.yhat_upper === 'number' ? i : -1))
    .filter((i) => i >= 0);

  const bandPath =
    bandIndices.length >= 2
      ? [
          ...bandIndices.map(
            (idx, k) => `${k === 0 ? 'M' : 'L'}${xAt(idx).toFixed(1)},${yAt(pts[idx].yhat_upper!).toFixed(1)}`
          ),
          ...[...bandIndices]
            .reverse()
            .map((idx) => `L${xAt(idx).toFixed(1)},${yAt(pts[idx].yhat_lower!).toFixed(1)}`),
          'Z',
        ].join(' ')
      : '';

  return (
    <div className="p-3.5 rounded-lg bg-white border border-black/[0.07] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-slate-500">
        <div className="flex items-center gap-3">
          {histPts && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-0.5 bg-slate-800 inline-block" /> Observed
            </span>
          )}
          {fcPts && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-0.5 bg-emerald-600 inline-block" /> Forecast &amp; Conformal Band
            </span>
          )}
          {pts.some((p) => p.isAnomaly) && (
            <span className="inline-flex items-center gap-1 text-rose-700">
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> Anomaly
            </span>
          )}
          {pts.some((p) => p.isBreak) && (
            <span className="inline-flex items-center gap-1 text-amber-700">
              <span className="w-2 h-0.5 bg-amber-500 inline-block" /> Structural Break
            </span>
          )}
        </div>
        <span className="tabular-nums">
          Range: {minV.toFixed(1)} – {maxV.toFixed(1)}
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36 overflow-visible">
        {bandPath && <path d={bandPath} fill="rgba(16, 185, 129, 0.14)" />}
        {pts.map((p, i) =>
          p.isBreak ? (
            <line
              key={`brk-${i}`}
              x1={xAt(i)}
              x2={xAt(i)}
              y1={padY / 2}
              y2={h - padY / 2}
              stroke="#F59E0B"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
          ) : null
        )}
        {histPts && <polyline fill="none" stroke="#0F172A" strokeWidth="1.8" points={histPts} />}
        {fcPts && <polyline fill="none" stroke="#059669" strokeWidth="2.1" points={fcPts} />}
        {pts.map((p, i) =>
          p.isAnomaly && typeof p.y === 'number' ? (
            <circle
              key={`anm-${i}`}
              cx={xAt(i)}
              cy={yAt(p.y)}
              r="4.2"
              fill="#E11D48"
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
          ) : null
        )}
      </svg>

      <div className="flex justify-between font-mono text-[10px] text-slate-400">
        <span>{pts[0]?.ds}</span>
        <span>{pts[pts.length - 1]?.ds}</span>
      </div>
    </div>
  );
};

export const DashboardApp: React.FC<DashboardAppProps> = ({
  session,
  onUpdateSession,
  onSignOut,
  onExitToPublic,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState<'keys' | 'quickstart' | 'account'>('keys');

  const [usage, setUsage] = useState<{
    forecasts_used: number;
    monthly_limit: number;
    rate_limit_per_minute: number;
    plan?: string;
  } | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [newKeyName, setNewKeyName] = useState('production');
  const [newKeyRole, setNewKeyRole] = useState<KeyRole>('analyst');
  const [newKeyExpiryDays, setNewKeyExpiryDays] = useState<number | null>(null);
  const [mintedSecret, setMintedSecret] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  const [me, setMe] = useState<{
    name?: string;
    email?: string;
    role?: string;
    email_verified?: boolean;
  } | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');

  const [billingStatus, setBillingStatus] = useState<{
    billing_status?: string;
    stripe_configured?: boolean;
    portal_available?: boolean;
  } | null>(null);
  const [proRequested, setProRequested] = useState(false);

  const [selectedEndpointId, setSelectedEndpointId] = useState<EndpointId>('forecast');
  const [codeLang, setCodeLang] = useState<CodeLang>('curl');
  const [customJsonMode, setCustomJsonMode] = useState(false);
  const [customBodyText, setCustomBodyText] = useState('');
  const [savedModels, setSavedModels] = useState<SavedModelItem[]>([]);
  const [testChart, setTestChart] = useState<ChartTelemetryState | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);
  const [testLatency, setTestLatency] = useState<number | null>(null);
  const [testStatusLabel, setTestStatusLabel] = useState<string>('200 OK');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [busy, setBusy] = useState(false);
  const [testingCall, setTestingCall] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
      const sections: Array<'keys' | 'quickstart' | 'account'> = ['keys', 'quickstart', 'account'];
      let current: 'keys' | 'quickstart' | 'account' = 'keys';
      for (const s of sections) {
        const el = document.getElementById(`portal-${s}`);
        if (el && el.getBoundingClientRect().top <= 180) {
          current = s;
        }
      }
      setActiveNav(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const effectiveEmail = me?.email || session.email;
  const effectiveRole = (me?.role as AuthSession['role'] | undefined) || session.role;
  const activePlan = (usage?.plan as AuthSession['plan'] | undefined) ?? session.plan;
  const baseUrl = getApiBaseUrl() || 'https://krama.anagatam.workers.dev';
  const selectedEndpoint = useMemo(
    () => PORTAL_ENDPOINTS.find((e) => e.id === selectedEndpointId) ?? PORTAL_ENDPOINTS[0],
    [selectedEndpointId]
  );
  const fullEndpointUrl = getApiBaseUrl()
    ? apiUrl(selectedEndpoint.path)
    : `https://krama.anagatam.workers.dev${selectedEndpoint.path}`;
  const displayKey = mintedSecret || session.apiKey || '<YOUR_KRAMA_API_KEY>';

  const activeSnippet = useMemo(
    () => buildSnippet(selectedEndpoint, codeLang, baseUrl, fullEndpointUrl, displayKey),
    [selectedEndpoint, codeLang, baseUrl, fullEndpointUrl, displayKey]
  );
  const snippetLines = useMemo(() => activeSnippet.split('\n'), [activeSnippet]);

  const apiCallWithSession = useCallback(
    async (sess: AuthSession, path: string, method = 'GET', body?: unknown) => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (sess.apiKey) headers['X-API-Key'] = sess.apiKey;
      else if (sess.bearerToken) headers.Authorization = `Bearer ${sess.bearerToken}`;
      const res = await safeFetchJson(path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.ok) return res.data;
      throw new Error(res.detail);
    },
    []
  );

  const apiCall = useCallback(
    (path: string, method = 'GET', body?: unknown) => apiCallWithSession(session, path, method, body),
    [apiCallWithSession, session]
  );

  const refreshAll = useCallback(
    async (overrideSession?: AuthSession) => {
      const activeSess = overrideSession ?? session;
      try {
        const [u, meRes, bilRes, mdlsRes] = await Promise.all([
          apiCallWithSession(activeSess, '/v1/usage'),
          apiCallWithSession(activeSess, '/v1/auth/me').catch(() => null),
          apiCallWithSession(activeSess, '/v1/billing/status').catch(() => null),
          apiCallWithSession(activeSess, '/v1/models').catch(() => []),
        ]);
        setUsage(u);
        if (meRes) setMe(meRes);
        if (bilRes) setBillingStatus(bilRes);
        if (Array.isArray(mdlsRes)) setSavedModels(mdlsRes);

        const resolvedRole = (meRes?.role as AuthSession['role'] | undefined) ?? activeSess.role;
        if (resolvedRole === 'admin') {
          const ks = await apiCallWithSession(activeSess, '/v1/api-keys').catch(() => []);
          setApiKeys(ks);
        } else {
          setApiKeys([]);
        }
      } catch (err) {
        setNotice({ text: (err as Error).message, tone: 'err' });
      }
    },
    [apiCallWithSession, session]
  );

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const jumpToSection = (tab: 'keys' | 'quickstart' | 'account') => {
    setActiveNav(tab);
    const el = document.getElementById(`portal-${tab}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleMintKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        name: newKeyName.trim(),
        role: newKeyRole,
      };
      if (newKeyExpiryDays) payload.expires_in_days = newKeyExpiryDays;
      const rec = await apiCall('/v1/api-keys', 'POST', payload);
      setMintedSecret(rec.api_key);
      setNewKeyName('');
      setNotice({ text: `Created ${rec.role} key "${rec.name}"`, tone: 'ok' });
      await refreshAll();
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const handleRotateKey = async (item: ApiKeyItem) => {
    setBusy(true);
    try {
      const rec = await apiCall(`/v1/api-keys/${item.key_id}/rotate`, 'POST', {});
      setMintedSecret(rec.api_key);
      setConfirmRevokeId(null);

      let nextSession = session;
      if (session.apiKey && session.apiKey.startsWith(item.key_prefix) && item.role === 'admin') {
        nextSession = { ...session, apiKey: rec.api_key };
        onUpdateSession?.(nextSession);
      }

      setNotice({ text: `Rotated "${item.name}" — previous secret revoked`, tone: 'ok' });
      await refreshAll(nextSession);
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    setBusy(true);
    try {
      await apiCall(`/v1/api-keys/${keyId}`, 'DELETE');
      setConfirmRevokeId(null);
      setNotice({ text: `Revoked key ${keyId}`, tone: 'ok' });
      await refreshAll();
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const handleUpgradePlan = async (targetPlan: 'free' | 'pro') => {
    setBusy(true);
    try {
      if (targetPlan === 'pro' && billingStatus && !billingStatus.stripe_configured) {
        const enquiry = await safeFetchJson('/v1/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: me?.name || effectiveEmail,
            email: effectiveEmail,
            company: session.tenantId,
            message: `Requesting Krama Pro ($3 / ₹250 mo) upgrade for workspace ${session.tenantId} (${effectiveEmail}).`,
          }),
        });
        if (!enquiry.ok) throw new Error(enquiry.detail);
        setProRequested(true);
        setNotice({
          text: `Pro upgrade request submitted (${enquiry.data.enquiry_id}) for ${effectiveEmail} — team@anagatam.dev will activate 25,000 calls/mo.`,
          tone: 'ok',
        });
        return;
      }

      const res = await apiCall('/v1/billing/checkout', 'POST', {
        plan: targetPlan,
        success_url: window.location.href,
        cancel_url: window.location.href,
      });
      if (res.checkout_url) {
        window.location.href = res.checkout_url;
        return;
      }
      setNotice({
        text: res.message || `Plan updated to ${targetPlan.toUpperCase()}`,
        tone: 'ok',
      });
      await refreshAll();
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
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
      setNotice({ text: res.message || 'Billing portal ready.', tone: 'ok' });
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!effectiveEmail) return;
    setBusy(true);
    try {
      const res = await apiCall('/v1/auth/resend-verification', 'POST', { email: effectiveEmail });
      setVerifyOpen(true);
      if (res.preview_code) {
        setVerifyCode(String(res.preview_code));
        setNotice({ text: `Verification code issued: ${res.preview_code}`, tone: 'ok' });
      } else {
        setNotice({ text: res.message || `Verification code sent to ${effectiveEmail}.`, tone: 'ok' });
      }
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveEmail || !verifyCode.trim()) return;
    setBusy(true);
    try {
      const res = await apiCall('/v1/auth/verify-email', 'POST', {
        email: effectiveEmail,
        code: verifyCode.trim(),
      });
      setVerifyOpen(false);
      setVerifyCode('');
      setNotice({ text: res.message || 'Email verified.', tone: 'ok' });
      await refreshAll();
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const handleQuickTestApi = async () => {
    setTestingCall(true);
    const started = performance.now();
    try {
      const isoDay = (offset: number) =>
        new Date(Date.UTC(2026, 0, 1 + offset)).toISOString().slice(0, 10);

      let requestBody: Record<string, unknown> | undefined;
      if (selectedEndpoint.method === 'GET') {
        requestBody = undefined;
      } else if (customJsonMode && customBodyText.trim()) {
        try {
          requestBody = JSON.parse(customBodyText) as Record<string, unknown>;
        } catch {
          throw new Error('Custom JSON payload is malformed. Fix syntax and try again.');
        }
      } else if (selectedEndpoint.id === 'forecast') {
        const sample = parseCSV(generatePresetCSV('seasonal', 36));
        requestBody = {
          periods: 7,
          data: sample,
          config: { model_type: 'krama', robust: true, interval_width: 0.9 },
        };
      } else if (selectedEndpoint.id === 'global') {
        const s1 = parseCSV(generatePresetCSV('seasonal', 16));
        const s2 = s1.map((pt) => ({ ...pt, y: Number((pt.y * 0.65).toFixed(2)) }));
        requestBody = { periods: 7, series: { sku_a: s1, sku_b: s2 } };
      } else if (selectedEndpoint.id === 'hierarchical') {
        const north = parseCSV(generatePresetCSV('seasonal', 16));
        const south = north.map((pt) => ({ ...pt, y: Number((pt.y * 0.72).toFixed(2)) }));
        requestBody = {
          method: 'mint',
          periods: 7,
          hierarchy: { Total: ['North', 'South'] },
          bottom_series: { North: north, South: south },
        };
      } else if (selectedEndpoint.id === 'anomalies') {
        const base = Array.from({ length: 32 }, (_, i) => ({
          ds: isoDay(i),
          y: Number((100 + i * 0.8 + (i === 18 ? 195 : 0)).toFixed(2)),
        }));
        requestBody = { z_threshold: 3.5, data: base };
      } else if (selectedEndpoint.id === 'changepoints') {
        const shifted = Array.from({ length: 44 }, (_, i) => ({
          ds: isoDay(i),
          y: Number((i < 20 ? 100 + 0.3 * i : 106 + 4.5 * (i - 20)).toFixed(2)),
        }));
        requestBody = { method: 'pelt', penalty: 0.2, data: shifted };
      } else if (selectedEndpoint.id === 'backtest') {
        const sample = parseCSV(generatePresetCSV('seasonal', 36));
        requestBody = {
          initial: 20,
          horizon: 7,
          period: 7,
          strategy: 'expanding',
          data: sample,
          config: { model_type: 'krama' },
        };
      } else if (selectedEndpoint.id === 'train') {
        const sample = parseCSV(generatePresetCSV('seasonal', 20));
        requestBody = {
          name: `portal-model-${new Date().toISOString().slice(11, 19).replace(/:/g, '')}`,
          data: sample,
          config: { model_type: 'krama', robust: true },
        };
      }

      const res = await apiCall(selectedEndpoint.path, selectedEndpoint.method, requestBody);
      const elapsed = Math.round(performance.now() - started);
      setTestLatency(elapsed);
      setTestStatusLabel(selectedEndpoint.id === 'train' ? '201 CREATED' : '200 OK');

      // Derive clean telemetry chart when response carries series/forecast/horizon metrics
      const inputRows = Array.isArray(requestBody?.data)
        ? (requestBody.data as Array<{ ds: string; y: number }>)
        : [];
      if (selectedEndpoint.id === 'forecast' && Array.isArray(res.forecast)) {
        const tailHist = inputRows.slice(-36).map((pt) => ({ ds: pt.ds, y: pt.y }));
        const fcPts = (res.forecast as Array<{ ds: string; yhat: number; yhat_lower: number; yhat_upper: number }>).map(
          (f) => ({ ds: f.ds, yhat: f.yhat, yhat_lower: f.yhat_lower, yhat_upper: f.yhat_upper })
        );
        setTestChart({ kind: 'forecast', points: [...tailHist, ...fcPts] });
      } else if (selectedEndpoint.id === 'anomalies' && inputRows.length > 0) {
        const flagged = new Set((res.anomalies ?? []).map((a: { ds: string }) => a.ds));
        setTestChart({
          kind: 'anomalies',
          points: inputRows.map((pt) => ({ ds: pt.ds, y: pt.y, isAnomaly: flagged.has(pt.ds) })),
        });
      } else if (selectedEndpoint.id === 'changepoints' && inputRows.length > 0) {
        const breaks = new Set(res.changepoint_dates ?? []);
        setTestChart({
          kind: 'changepoints',
          points: inputRows.map((pt) => ({ ds: pt.ds, y: pt.y, isBreak: breaks.has(pt.ds) })),
        });
      } else if (selectedEndpoint.id === 'backtest' && Array.isArray(res.by_horizon)) {
        setTestChart({ kind: 'backtest', points: [], bars: res.by_horizon });
      } else {
        setTestChart(null);
      }

      let concise = res;
      if (selectedEndpoint.id === 'forecast') {
        concise = {
          model_type: res.model_type,
          n_forecast: res.n_forecast,
          fit_time_ms: res.fit_time_ms,
          forecast: (res.forecast ?? []).slice(0, 3),
        };
      } else if (selectedEndpoint.id === 'audit') {
        concise = {
          tenant_id: res.tenant_id,
          chain_valid: res.chain_valid,
          count: res.count,
          latest_entries: (res.entries ?? []).slice(-3),
        };
      }

      setTestResult(JSON.stringify(concise, null, 2));
      setNotice({
        text: `${selectedEndpoint.method} ${selectedEndpoint.path} · OK (${elapsed} ms)`,
        tone: 'ok',
      });
      await refreshAll();
    } catch (err) {
      const elapsed = Math.round(performance.now() - started);
      setTestLatency(elapsed);
      setTestStatusLabel('ERROR');
      setTestChart(null);
      setTestResult(JSON.stringify({ detail: (err as Error).message }, null, 2));
      setNotice({ text: `Request failed: ${(err as Error).message}`, tone: 'err' });
    } finally {
      setTestingCall(false);
    }
  };

  const handleUploadCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const rows = parseCSV(text);
      if (rows.length < 2) {
        throw new Error('CSV must contain header columns ds,y and at least 2 valid rows.');
      }
      const nextPayload: Record<string, unknown> =
        selectedEndpoint.id === 'anomalies'
          ? { z_threshold: 3.5, data: rows }
          : selectedEndpoint.id === 'changepoints'
            ? { method: 'pelt', penalty: 0.05, data: rows }
            : selectedEndpoint.id === 'backtest'
              ? {
                  initial: Math.max(10, Math.floor(rows.length * 0.5)),
                  horizon: 7,
                  period: 7,
                  strategy: 'expanding',
                  data: rows,
                  config: { model_type: 'krama' },
                }
              : selectedEndpoint.id === 'train'
                ? {
                    name: file.name.replace(/\.[^.]+$/, '') || 'csv-model',
                    data: rows,
                    config: { model_type: 'krama', robust: true },
                  }
                : {
                    periods: 14,
                    data: rows,
                    config: { model_type: 'krama', robust: true, interval_width: 0.9 },
                  };

      if (selectedEndpoint.method === 'GET' || selectedEndpoint.id === 'global' || selectedEndpoint.id === 'hierarchical') {
        setSelectedEndpointId('forecast');
      }
      setCustomJsonMode(true);
      setCustomBodyText(JSON.stringify(nextPayload, null, 2));
      setNotice({ text: `Loaded ${rows.length} rows from "${file.name}". Click Run to execute.`, tone: 'ok' });
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
    }
  };

  const handlePredictSavedModel = async (mdl: SavedModelItem) => {
    setTestingCall(true);
    const started = performance.now();
    try {
      const res = await apiCall(`/v1/models/${mdl.model_id}/predict`, 'POST', { periods: 7 });
      const elapsed = Math.round(performance.now() - started);
      setTestLatency(elapsed);
      setTestStatusLabel('200 OK');
      if (Array.isArray(res.forecast)) {
        setTestChart({
          kind: 'forecast',
          points: (res.forecast as Array<{ ds: string; yhat: number; yhat_lower: number; yhat_upper: number }>).map(
            (f) => ({ ds: f.ds, yhat: f.yhat, yhat_lower: f.yhat_lower, yhat_upper: f.yhat_upper })
          ),
        });
      } else {
        setTestChart(null);
      }
      setTestResult(
        JSON.stringify(
          {
            saved_model: mdl.name,
            model_id: mdl.model_id,
            model_type: res.model_type,
            n_forecast: res.n_forecast,
            forecast: (res.forecast ?? []).slice(0, 3),
          },
          null,
          2
        )
      );
      setNotice({ text: `POST /v1/models/${mdl.model_id}/predict · 200 OK (${elapsed} ms)`, tone: 'ok' });
      await refreshAll();
    } catch (err) {
      setTestStatusLabel('ERROR');
      setTestResult(JSON.stringify({ detail: (err as Error).message }, null, 2));
      setNotice({ text: `Predict failed: ${(err as Error).message}`, tone: 'err' });
    } finally {
      setTestingCall(false);
    }
  };

  const handleDeleteSavedModel = async (mdl: SavedModelItem) => {
    setTestingCall(true);
    try {
      await apiCall(`/v1/models/${mdl.model_id}`, 'DELETE');
      setSavedModels((prev) => prev.filter((item) => item.model_id !== mdl.model_id));
      setNotice({ text: `Deleted saved model "${mdl.name}" (${mdl.model_id}).`, tone: 'ok' });
      await refreshAll();
    } catch (err) {
      setNotice({ text: `Delete model failed: ${(err as Error).message}`, tone: 'err' });
    } finally {
      setTestingCall(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setNotice({ text: 'New password must be at least 8 characters.', tone: 'err' });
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
      setNotice({ text: res.message || 'Password updated.', tone: 'ok' });
    } catch (err) {
      setNotice({ text: (err as Error).message, tone: 'err' });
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
      setNotice({ text: (err as Error).message, tone: 'err' });
      setBusy(false);
    }
  };

  const handleCopy = (id: string, txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const quotaUsed = usage?.forecasts_used ?? 0;
  const quotaMax = usage?.monthly_limit ?? (activePlan === 'pro' ? 25000 : 500);
  const quotaPct = Math.min(100, Math.round((quotaUsed / Math.max(1, quotaMax)) * 100));
  const activeKeyCount = apiKeys.filter((k) => !k.revoked).length;
  const quotaBarColor =
    quotaPct >= 95 ? 'bg-rose-500' : quotaPct >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
  const sessionKeyPrefix = session.apiKey ? session.apiKey.slice(0, 16) : null;
  const isViewerOnly = effectiveRole === 'viewer' && selectedEndpoint.minRole === 'analyst';

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex flex-col">
      {/* Brand-Matched Floating / Docked Header with Dead-Center Navigation */}
      <header
        className={`sticky z-40 transition-all duration-300 ${
          scrolled ? 'top-2.5 px-3 sm:px-5' : 'top-0 px-0'
        }`}
      >
        <div
          className={`mx-auto transition-[max-width,border-radius,padding,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            scrolled
              ? 'max-w-[1180px] rounded-full p-[4px] border border-dotted border-[#CBD5E1] bg-white/95 backdrop-blur-sm shadow-[0_10px_32px_rgba(15,23,42,0.07)]'
              : 'max-w-full bg-white/96 border-b border-slate-200/80'
          }`}
        >
          <div
            className={`grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-4 transition-all duration-300 ${
              scrolled
                ? 'h-[52px] px-4 sm:px-5 rounded-full border border-black/[0.08] bg-white/95'
                : 'h-[66px] px-5 sm:px-8 max-w-6xl mx-auto'
            }`}
          >
            {/* Left: Krama Animated Signal Logo */}
            <div className="flex items-center gap-3 min-w-0 justify-self-start">
              <button
                type="button"
                onClick={onExitToPublic}
                className="flex items-center gap-2.5 shrink-0 cursor-pointer group/brand"
              >
                <span className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center ring-1 ring-black/10 overflow-hidden transition-transform duration-200 group-hover/brand:scale-105">
                  <svg width="17" height="17" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M2.5 11.5L6 8L8.5 10L13.5 4.5"
                      stroke="rgba(255,255,255,0.45)"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M2.5 11.5L6 8L8.5 10L13.5 4.5"
                      stroke="#FFFFFF"
                      strokeWidth="1.85"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="animate-logo-trace"
                    />
                    <circle cx="13.5" cy="4.5" r="3.1" fill="#34D399" className="animate-beacon-ring" />
                    <circle cx="13.5" cy="4.5" r="1.5" fill="#34D399" />
                  </svg>
                </span>
                <span className="font-sans font-bold text-[18px] tracking-[-0.03em] text-slate-950">
                  Krama
                </span>
              </button>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200/80 font-mono text-[10px] font-semibold text-slate-600">
                API Portal
              </span>
            </div>

            {/* Center: Mathematically Centered Section Jump Dock */}
            <nav className="hidden md:flex items-center p-1 rounded-full bg-slate-100/85 border border-slate-200/75 justify-self-center">
              {(
                [
                  { id: 'keys', label: 'API Keys' },
                  { id: 'quickstart', label: 'Quickstart' },
                  { id: 'account', label: 'Account' },
                ] as const
              ).map((item) => {
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jumpToSection(item.id)}
                    className={`relative px-4 py-1 rounded-full font-sans text-[12.5px] transition-colors cursor-pointer ${
                      isActive ? 'text-slate-950 font-semibold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="portalNavPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-2xs border border-black/[0.06]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right: Site Return + Sign Out */}
            <div className="flex items-center gap-2 shrink-0 justify-self-end">
              <button
                type="button"
                onClick={onExitToPublic}
                className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100/70 cursor-pointer transition-colors"
              >
                <span>Back to Site</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 font-sans text-xs font-semibold text-slate-800 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-500" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Band Aligned on Shared max-w-6xl Grid */}
      <section className="relative border-b border-dotted border-black/15 bg-white overflow-hidden">
        <AnimatedGridCubes />
        <div className="animate-glow-breathe absolute inset-x-0 top-0 h-[250px] pointer-events-none bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(79,70,229,0.065),transparent_70%)]" />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12 z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-xl">
            <div className="animate-hero-1 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200/90 text-[11px] font-mono uppercase tracking-wider text-slate-600 mb-3.5">
              <SectionStatusLight />
              <span>Developer API Portal</span>
              <span className="text-slate-300">·</span>
              <span className="text-emerald-700 font-semibold">Edge Live</span>
            </div>
            <h1 className="animate-hero-2 font-sans font-bold text-3xl sm:text-4xl tracking-[-0.035em] text-slate-900 leading-[1.08]">
              API Keys &amp; Edge Quickstart
            </h1>
            <p className="animate-hero-3 text-[15px] text-slate-600 mt-2 leading-relaxed">
              Authenticate forecasting, anomaly, backtest, and model endpoints over HTTPS with{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 font-mono text-[12.5px] text-slate-900">
                X-API-Key
              </code>
              .
            </p>
          </div>

          <div className="animate-hero-4 flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy('baseUrl', baseUrl)}
              className="h-10 inline-flex items-center gap-2 px-3.5 rounded-xl text-[12px] font-mono text-slate-700 bg-slate-50/90 border border-slate-200 hover:border-slate-300 hover:bg-white transition-all cursor-pointer shadow-2xs"
            >
              <span className="text-indigo-600 font-semibold">$</span>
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
              className="h-10 inline-flex items-center gap-1.5 px-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-[12.5px] font-semibold text-slate-800 transition-colors shadow-2xs"
            >
              <span>OpenAPI Docs</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>
        </div>
      </section>

      {/* Main Workspace Stage */}
      <main className="flex-1 bg-[#FAFAFC] py-8 sm:py-10">
        <div className="max-w-6xl w-full mx-auto px-5 sm:px-8 space-y-7">
          {/* Status Toast */}
          <AnimatePresence>
            {notice && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className={`px-4 py-2.5 rounded-xl border font-mono text-xs flex items-center justify-between gap-3 ${
                  notice.tone === 'err'
                    ? 'bg-rose-50/80 border-rose-200 text-rose-800'
                    : 'bg-white border-slate-200/90 text-slate-700 shadow-2xs'
                }`}
              >
                <span>{notice.text}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 3-Column Uniform Telemetry Summary Strip */}
          <div className="trata-box-container">
            <div className="trata-box bg-white grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
              {/* Monthly Usage */}
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-3 min-h-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-slate-500">
                    Monthly Quota
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                    {quotaPct}% used
                  </span>
                </div>
                <div className="font-sans font-bold text-xl tracking-tight text-slate-950 tabular-nums">
                  {quotaUsed.toLocaleString()}{' '}
                  <span className="text-xs font-mono font-normal text-slate-500">
                    / {quotaMax.toLocaleString()} calls
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${quotaBarColor}`}
                    style={{ width: `${Math.max(3, quotaPct)}%` }}
                  />
                </div>
              </div>

              {/* Plan & Billing */}
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-3 min-h-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-slate-500">
                    Plan &amp; Ceiling
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold border ${
                      activePlan === 'pro'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {activePlan === 'pro' ? 'Krama Pro' : 'Krama Open'}
                  </span>
                </div>
                <div className="font-sans font-bold text-xl tracking-tight text-slate-950 tabular-nums">
                  {usage?.rate_limit_per_minute ?? 60}{' '}
                  <span className="text-xs font-mono font-normal text-slate-500">req / minute</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {activePlan !== 'pro' ? (
                    proRequested ? (
                      <span className="h-8 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Pro Upgrade Requested
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || effectiveRole !== 'admin'}
                        onClick={() => void handleUpgradePlan('pro')}
                        className="krama-shimmer-btn h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-[11.5px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <CreditCard className="w-3 h-3 text-emerald-400" />
                        <span>
                          {billingStatus?.stripe_configured
                            ? 'Upgrade Pro ($3 / ₹250)'
                            : 'Request Pro ($3 / ₹250)'}
                        </span>
                      </button>
                    )
                  ) : (
                    <span className="h-8 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> 25,000 calls/mo active
                    </span>
                  )}
                  {billingStatus?.portal_available && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleOpenBillingPortal()}
                      className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-sans text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Billing</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Identity & Inline Email Verification */}
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-3 min-h-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-slate-500">
                    Workspace Identity
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] font-semibold text-slate-700">
                    {effectiveRole}
                  </span>
                </div>
                <div className="font-mono text-xs font-semibold text-slate-900 truncate" title={effectiveEmail}>
                  {effectiveEmail}
                </div>
                <div>
                  {me?.email_verified ? (
                    <span className="h-8 inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-emerald-700">
                      <MailCheck className="w-3.5 h-3.5" /> Email verified
                    </span>
                  ) : verifyOpen ? (
                    <form onSubmit={handleConfirmVerification} className="flex items-center gap-1.5">
                      <input
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value)}
                        placeholder="6-digit code"
                        maxLength={8}
                        className="h-8 w-28 px-2.5 rounded-lg border border-slate-200 font-mono text-[11px] focus:outline-none focus:border-slate-950"
                      />
                      <button
                        type="submit"
                        disabled={busy || !verifyCode.trim()}
                        className="h-8 px-2.5 rounded-lg bg-slate-900 text-white font-sans text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => setVerifyOpen(false)}
                        className="h-8 px-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Cancel verification"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : me ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleResendVerification()}
                      className="h-8 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-amber-700 hover:underline cursor-pointer"
                    >
                      <MailWarning className="w-3.5 h-3.5" /> Verify email
                    </button>
                  ) : (
                    <span className="h-8 inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                      <Lock className="w-3 h-3" /> TLS 1.3 · SHA-256 Auth
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 01. API KEY VAULT */}
          <section id="portal-keys" className="scroll-mt-24">
            <div className="trata-box-container">
              <div className="trata-box overflow-hidden bg-white">
                <div className="px-5 sm:px-6 py-3.5 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 select-none" aria-hidden="true">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                    </div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-800">
                      01 / API Key Vault
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
                    <Lock className="w-3 h-3 text-emerald-600" />
                    <span>SHA-256 hashed · {activeKeyCount} active</span>
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  {/* Single-Row Precision-Aligned Mint Bar (h-9 across every control) */}
                  {effectiveRole === 'admin' && (
                    <form
                      onSubmit={handleMintKey}
                      className="grid grid-cols-1 lg:grid-cols-[minmax(220px,1fr)_auto_auto_auto] gap-2.5 items-center"
                    >
                      <div className="relative">
                        <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          value={newKeyName}
                          onChange={(e) => setNewKeyName(e.target.value)}
                          placeholder="Key label (e.g. prod-forecast-worker)"
                          className="h-9 w-full pl-9 pr-3 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-900 focus:outline-none focus:border-slate-950 transition-colors"
                        />
                      </div>

                      <div
                        className="h-9 inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/80 font-mono text-[11px] justify-self-start"
                        role="group"
                        aria-label="API key role"
                      >
                        {(['analyst', 'admin', 'viewer'] as KeyRole[]).map((roleOpt) => {
                          const active = newKeyRole === roleOpt;
                          return (
                            <button
                              key={roleOpt}
                              type="button"
                              onClick={() => setNewKeyRole(roleOpt)}
                              className={`relative h-full px-2.5 rounded-md transition-colors cursor-pointer ${
                                active ? 'text-slate-950 font-semibold' : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="keyRolePill"
                                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                                  className="absolute inset-0 rounded-md bg-white shadow-2xs border border-black/[0.06]"
                                />
                              )}
                              <span className="relative z-10">{roleOpt}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div
                        className="h-9 inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/80 font-mono text-[11px] justify-self-start"
                        role="group"
                        aria-label="Key expiration"
                      >
                        {EXPIRY_OPTIONS.map((opt) => {
                          const active = newKeyExpiryDays === opt.days;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => setNewKeyExpiryDays(opt.days)}
                              className={`h-full px-2.5 rounded-md transition-colors cursor-pointer ${
                                active
                                  ? 'bg-white text-slate-950 font-semibold shadow-2xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="submit"
                        disabled={busy || !newKeyName.trim()}
                        className="krama-shimmer-btn h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50 justify-self-start lg:justify-self-stretch"
                      >
                        + Issue Key
                      </button>
                    </form>
                  )}

                  {/* One-Time Revealed Secret Vault */}
                  <AnimatePresence>
                    {mintedSecret && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="p-4 rounded-xl bg-[#0B101B] border border-slate-800 text-white flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs min-w-0">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold uppercase text-[10px]">
                            One-Time Secret
                          </span>
                          <code className="px-2.5 py-1 rounded bg-white/[0.07] border border-white/15 select-all break-all text-emerald-300">
                            {mintedSecret}
                          </code>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopy('secret', mintedSecret)}
                            className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-white text-slate-950 font-mono text-[11px] font-semibold cursor-pointer"
                          >
                            {copiedId === 'secret' ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedId === 'secret' ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMintedSecret(null)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                            aria-label="Hide secret"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Straight-Column API Keys Table */}
                  <div className="border-t border-[#EFEFEF]">
                    {apiKeys.length > 0 && (
                      <div className="hidden md:grid grid-cols-[minmax(160px,1.25fr)_175px_90px_minmax(175px,1.15fr)_170px] items-center gap-3 py-2.5 px-2 font-mono text-[10px] uppercase tracking-wider text-slate-400 border-b border-[#F3F3F3]">
                        <span>Label</span>
                        <span>Prefix</span>
                        <span>Role</span>
                        <span>Lifecycle</span>
                        <span className="text-right">Actions</span>
                      </div>
                    )}

                    <div className="divide-y divide-[#F0F0F0] font-mono text-xs">
                      {apiKeys.length === 0 ? (
                        <div className="py-5 text-slate-500 text-center">
                          {effectiveRole === 'admin'
                            ? 'No API keys issued yet — create one above.'
                            : `Signed in with ${effectiveRole} scope. Admin credentials required to manage workspace API keys.`}
                        </div>
                      ) : (
                        apiKeys.map((k) => {
                          const expLabel = formatShortDate(k.expires_at);
                          const lastUsedLabel = formatShortDate(k.last_used_at);
                          const confirming = confirmRevokeId === k.key_id;
                          const isCurrentSessionKey =
                            Boolean(sessionKeyPrefix) && k.key_prefix === sessionKeyPrefix && !k.revoked;

                          return (
                            <div
                              key={k.key_id}
                              className="py-3 px-2 grid grid-cols-1 md:grid-cols-[minmax(160px,1.25fr)_175px_90px_minmax(175px,1.15fr)_170px] items-center gap-2.5 md:gap-3 hover:bg-slate-50/70 transition-colors"
                            >
                              {/* Label */}
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    k.revoked ? 'bg-rose-400' : 'bg-emerald-500'
                                  }`}
                                />
                                <strong
                                  className={`text-slate-950 truncate ${
                                    k.revoked ? 'line-through opacity-55' : ''
                                  }`}
                                  title={k.name}
                                >
                                  {k.name}
                                </strong>
                                {isCurrentSessionKey && (
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-[9.5px] font-semibold shrink-0">
                                    Active
                                  </span>
                                )}
                              </div>

                              {/* Prefix */}
                              <div>
                                <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] inline-block">
                                  {k.key_prefix}…
                                </code>
                              </div>

                              {/* Role */}
                              <div>
                                <span className="px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200/90 text-slate-700 text-[10.5px] inline-block">
                                  {k.role}
                                </span>
                              </div>

                              {/* Lifecycle */}
                              <div className="text-[11px] tabular-nums">
                                {k.revoked ? (
                                  <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10px]">
                                    REVOKED
                                  </span>
                                ) : (
                                  <span className="text-slate-500">
                                    {expLabel ? `Exp ${expLabel}` : 'No expiry'}
                                    {lastUsedLabel ? ` · Used ${lastUsedLabel}` : ' · Unused'}
                                  </span>
                                )}
                              </div>

                              {/* Actions */}
                              <div className="flex items-center md:justify-end gap-2">
                                {!k.revoked && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => void handleRotateKey(k)}
                                      className="h-7 inline-flex items-center gap-1 px-2.5 rounded-md border border-slate-200 bg-white hover:border-slate-300 text-slate-700 text-[11px] font-medium cursor-pointer disabled:opacity-50"
                                      title="Issue new secret and revoke old key atomically"
                                    >
                                      <RefreshCw className="w-3 h-3 text-slate-500" />
                                      <span>Rotate</span>
                                    </button>

                                    {confirming ? (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => void handleRevokeKey(k.key_id)}
                                          className="h-7 px-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmRevokeId(null)}
                                          className="h-7 px-2 rounded-md border border-slate-200 bg-white text-slate-600 text-[11px] cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={busy || (isCurrentSessionKey && !session.bearerToken)}
                                        onClick={() => setConfirmRevokeId(k.key_id)}
                                        className="h-7 inline-flex items-center gap-1 px-2.5 rounded-md border border-transparent hover:border-rose-200 hover:bg-rose-50 text-rose-600 text-[11px] font-medium cursor-pointer disabled:opacity-40"
                                        title={
                                          isCurrentSessionKey && !session.bearerToken
                                            ? 'Rotate this key instead of revoking your active session key'
                                            : 'Revoke this API key'
                                        }
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>Revoke</span>
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 02. INTERACTIVE API QUICKSTART & LIVE RUNNER (ALL 9 ENDPOINTS WORKING) */}
          <section id="portal-quickstart" className="scroll-mt-24">
            <div className="trata-box-container">
              <div className="trata-box overflow-hidden bg-white">
                {/* Uniform Height Toolbar */}
                <div className="px-5 sm:px-6 py-3.5 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PORTAL_ENDPOINTS.map((ep) => {
                      const active = selectedEndpointId === ep.id;
                      return (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() => {
                            setSelectedEndpointId(ep.id);
                            if (ep.method === 'GET') {
                              setCustomJsonMode(false);
                            } else if (customJsonMode && ep.payloadPreview) {
                              setCustomBodyText(JSON.stringify(ep.payloadPreview, null, 2));
                            }
                          }}
                          className={`h-8 px-2.5 rounded-lg font-mono text-[11px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-950 text-white font-semibold'
                              : 'bg-white border border-slate-200/90 text-slate-600 hover:text-slate-950 hover:border-slate-300'
                          }`}
                        >
                          {ep.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      ref={csvFileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleUploadCsv}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => csvFileInputRef.current?.click()}
                      className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-mono text-[11px] font-semibold text-slate-700 cursor-pointer"
                      title="Load custom ds,y CSV file into request payload"
                    >
                      <Upload className="w-3 h-3 text-slate-500" />
                      <span>Upload CSV</span>
                    </button>

                    {selectedEndpoint.method === 'POST' && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = !customJsonMode;
                          setCustomJsonMode(next);
                          if (next && selectedEndpoint.payloadPreview) {
                            setCustomBodyText(JSON.stringify(selectedEndpoint.payloadPreview, null, 2));
                          }
                        }}
                        className={`h-8 px-2.5 rounded-lg border font-mono text-[11px] font-semibold cursor-pointer transition-colors ${
                          customJsonMode
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {customJsonMode ? 'View Code' : 'Edit JSON'}
                      </button>
                    )}

                    <div className="h-8 inline-flex items-center p-0.5 rounded-lg bg-slate-200/75 border border-slate-200/80 font-mono text-[11px]">
                      {(['curl', 'python', 'node'] as CodeLang[]).map((lang) => {
                        const active = codeLang === lang;
                        return (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => setCodeLang(lang)}
                            className={`relative h-full px-2.5 rounded-md uppercase cursor-pointer transition-colors ${
                              active ? 'text-slate-950 font-semibold' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="codeLangPill"
                                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                                className="absolute inset-0 rounded-md bg-white shadow-2xs"
                              />
                            )}
                            <span className="relative z-10">{lang}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy('snippet', activeSnippet)}
                      className="h-8 inline-flex items-center gap-1 px-3 rounded-lg border border-slate-200 bg-white hover:border-slate-300 font-mono text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      {copiedId === 'snippet' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === 'snippet' ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={testingCall || isViewerOnly}
                      onClick={() => void handleQuickTestApi()}
                      title={isViewerOnly ? "Requires 'analyst' or 'admin' key" : `Send live ${selectedEndpoint.method} request`}
                      className="krama-shimmer-btn h-8 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Play className="w-3 h-3 text-emerald-400" />
                      <span>{testingCall ? 'Running…' : `Run ${selectedEndpoint.label}`}</span>
                    </button>
                  </div>
                </div>

                {/* Dark Code Viewport with Always-On IDE Syntax Highlighting */}
                <div className="bg-[#0B101B]">
                  <div className="px-5 sm:px-6 py-2.5 bg-[#111827] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="flex items-center gap-1.5 select-none" aria-hidden="true">
                        <span className="w-2 h-2 rounded-full bg-[#FF5F56]" />
                        <span className="w-2 h-2 rounded-full bg-[#FFBD2E]" />
                        <span className="w-2 h-2 rounded-full bg-[#27C93F]" />
                      </span>
                      <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold text-[10px]">
                        {selectedEndpoint.method}
                      </span>
                      <span className="text-slate-100 font-semibold">{selectedEndpoint.path}</span>
                    </div>
                    <span className="text-[11px] text-slate-300">{selectedEndpoint.summary}</span>
                  </div>

                  {customJsonMode && selectedEndpoint.method === 'POST' ? (
                    <div className="p-5 sm:px-6 space-y-2">
                      <div className="flex items-center justify-between font-mono text-[10.5px] text-slate-400">
                        <span>CUSTOM JSON REQUEST BODY</span>
                        <button
                          type="button"
                          onClick={() =>
                            selectedEndpoint.payloadPreview &&
                            setCustomBodyText(JSON.stringify(selectedEndpoint.payloadPreview, null, 2))
                          }
                          className="text-slate-300 hover:text-white cursor-pointer"
                        >
                          Reset template
                        </button>
                      </div>
                      <textarea
                        value={customBodyText}
                        onChange={(e) => setCustomBodyText(e.target.value)}
                        rows={11}
                        spellCheck={false}
                        className="w-full p-3.5 rounded-lg bg-[#111827] border border-slate-700 font-mono text-[11.5px] text-emerald-300 leading-relaxed focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  ) : (
                    <div className="p-5 sm:px-6 overflow-x-auto font-mono text-[11.5px] leading-[1.68] text-slate-100">
                      {snippetLines.map((line, i) => (
                        <div key={i} className="table-row">
                          <span className="table-cell select-none pr-4 text-right text-slate-500 tabular-nums w-7">
                            {i + 1}
                          </span>
                          <span className="table-cell whitespace-pre pr-4">
                            {highlightCodeLine(line, codeLang)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Live JSON Response Drawer */}
                <AnimatePresence>
                  {testResult && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className={`border-t overflow-hidden ${
                        testStatusLabel === 'ERROR'
                          ? 'border-rose-200/80 bg-rose-50/40'
                          : 'border-emerald-200/80 bg-emerald-50/40'
                      }`}
                    >
                      <div className="p-5 sm:px-6 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                testStatusLabel === 'ERROR'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {testStatusLabel}
                            </span>
                            <span className="font-semibold text-slate-700">
                              {selectedEndpoint.method} {selectedEndpoint.path}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            {testLatency !== null && (
                              <span className="text-slate-500 tabular-nums">{testLatency} ms</span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleCopy('response', testResult)}
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-950 cursor-pointer"
                            >
                              {copiedId === 'response' ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              <span>{copiedId === 'response' ? 'Copied' : 'Copy JSON'}</span>
                            </button>
                          </div>
                        </div>
                        {testChart && testStatusLabel !== 'ERROR' && (
                          <ResponseTelemetryChart chart={testChart} />
                        )}
                        <pre className="p-4 rounded-lg bg-[#0B101B] border border-slate-800/90 font-mono text-[11px] text-slate-100 overflow-x-auto leading-relaxed max-h-72">
                          {testResult.split('\n').map((line, i) => (
                            <div key={i} className="whitespace-pre pr-3">
                              {highlightCodeLine(line, 'node')}
                            </div>
                          ))}
                        </pre>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Saved Models Quick Predict Bar (when trained models exist in D1) */}
                {savedModels.length > 0 && (
                  <div className="px-5 sm:px-6 py-2.5 border-t border-[#EAEAEA] bg-slate-50/70 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span className="text-slate-400 uppercase font-semibold mr-1">Saved Models:</span>
                    {savedModels.slice(0, 5).map((m) => (
                      <div
                        key={m.model_id}
                        className="inline-flex items-center rounded-md bg-white border border-slate-200 hover:border-slate-400 transition-colors overflow-hidden"
                      >
                        <button
                          type="button"
                          disabled={testingCall || effectiveRole === 'viewer'}
                          onClick={() => void handlePredictSavedModel(m)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-slate-800 cursor-pointer disabled:opacity-50"
                          title={`Run POST /v1/models/${m.model_id}/predict`}
                        >
                          <Play className="w-2.5 h-2.5 text-emerald-600" />
                          <span className="font-semibold">{m.name}</span>
                          <span className="text-slate-400">({m.model_type})</span>
                        </button>
                        <button
                          type="button"
                          disabled={testingCall || effectiveRole === 'viewer'}
                          onClick={() => void handleDeleteSavedModel(m)}
                          className="px-1.5 py-1 border-l border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50 transition-colors"
                          title={`Delete model ${m.name}`}
                          aria-label={`Delete saved model ${m.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* OpenAPI Reference Footer */}
                <div className="px-5 sm:px-6 py-3 border-t border-[#EAEAEA] bg-[#FAFBFD] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-600">
                  <span>
                    {mintedSecret || session.apiKey
                      ? 'Active API key embedded directly in above code snippets.'
                      : 'Sign in created a Bearer session — issue an API key in Section 01 to embed X-API-Key.'}
                  </span>
                  <a
                    href={`${baseUrl}/docs`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 font-semibold shrink-0"
                  >
                    <span>Interactive Swagger (/docs)</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* 03. SYMMETRIC QUIET ACCOUNT & WORKSPACE SECURITY */}
          <section
            id="portal-account"
            className="scroll-mt-24 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch"
          >
            <div className="trata-box-container flex flex-col">
              <form
                onSubmit={handleChangePassword}
                className="trata-box bg-white p-6 flex-1 flex flex-col justify-between gap-4 min-h-[188px]"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-sans font-bold text-sm text-slate-950">Update Password</h2>
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Rotate login credentials for <strong className="font-mono text-slate-700">{effectiveEmail}</strong> without interrupting API keys.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center">
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-950"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (8+)"
                    className="h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-950"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:border-slate-400 font-sans text-xs font-semibold text-slate-800 cursor-pointer disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    Update
                  </button>
                </div>
              </form>
            </div>

            <div className="trata-box-container flex flex-col">
              <form
                onSubmit={handleDeleteTenant}
                className="trata-box bg-white p-6 flex-1 flex flex-col justify-between gap-4 min-h-[188px] border-rose-200/70"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-sans font-bold text-sm text-rose-700">Delete Workspace</h2>
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {effectiveRole === 'admin' ? (
                      <>
                        Permanently erases this tenant, usage history, and all API keys. Type{' '}
                        <strong className="font-mono text-rose-700">DELETE</strong> to confirm.
                      </>
                    ) : (
                      'Requires admin role permissions to delete the workspace.'
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-center">
                  <input
                    type="text"
                    disabled={effectiveRole !== 'admin'}
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder={effectiveRole === 'admin' ? 'Type DELETE' : 'Admin required'}
                    className="h-9 px-3 rounded-lg border border-rose-200 font-mono text-xs focus:outline-none focus:border-rose-500 disabled:bg-slate-50"
                  />
                  <button
                    type="submit"
                    disabled={
                      busy ||
                      effectiveRole !== 'admin' ||
                      deleteConfirmText.trim().toUpperCase() !== 'DELETE'
                    }
                    className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-sans text-xs font-semibold cursor-pointer disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    Delete Account
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
