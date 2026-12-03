import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  Terminal,
} from 'lucide-react';
import { AppView, AuthSession, PRICING_PLANS } from '../data/kramaData';
import { checkLiveBackendHealth, getApiBaseUrl, safeFetchJson } from '../data/kramaSandboxApi';
import { PythonCodeBlock } from '../components/PythonCodeBlock';

interface PublicPageBaseProps {
  onBackHome: () => void;
  onNavigateView: (v: AppView) => void;
}

export const PricingPage: React.FC<
  PublicPageBaseProps & { onSelectPlan: (plan: 'free' | 'pro' | 'enterprise') => void }
> = ({ onBackHome, onSelectPlan }) => {
  return (
    <section className="pt-12 pb-20 sm:pt-16 sm:pb-24 bg-white min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 hover:text-slate-950 mb-8 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>

        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-50 border border-slate-200 font-mono text-[11px] uppercase tracking-wider text-slate-600 mb-4">
            PRICING &amp; DEPLOYMENT PLANS
          </div>
          <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] tracking-[-0.03em] leading-[1.12] mb-3.5">
            Transparent plans aligned with SaaS quotas.
          </h1>
          <p className="text-[16px] sm:text-[18px] text-slate-600 leading-relaxed">
            Every tier includes Krama MAP decomposition, 4-Model CV Ensemble, Split Conformal intervals, and SHA-256 audit logging.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-6">
          {PRICING_PLANS.map((plan) => (
            <div key={plan.id} className="trata-box-container h-full flex flex-col">
              <div className="trata-box p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                      {plan.id.toUpperCase()} TIER
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold ${plan.id === 'pro'
                        ? 'bg-slate-950 text-white'
                        : 'bg-slate-100 text-slate-700'
                        }`}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <h2 className="font-sans font-bold text-xl text-slate-950 mb-1.5">{plan.name}</h2>
                  <div className="flex items-baseline gap-2.5 flex-wrap mb-3">
                    <span className="font-mono font-bold text-3xl text-slate-950">{plan.price}</span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100/90 border border-slate-200/80 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {plan.inrPrice} INR
                    </span>
                    <span className="font-mono text-xs text-slate-500">{plan.cadence}</span>
                  </div>
                  <p className="text-[13px] text-slate-600 leading-snug md:min-h-[46px] mb-4 pb-4 border-b border-slate-100">
                    {plan.description}
                  </p>

                  <ul className="space-y-2 mb-6">
                    {plan.limits.map((lim) => (
                      <li
                        key={lim}
                        className="flex items-start gap-2 text-[13px] text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan(plan.id)}
                  className={`w-full py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${plan.id === 'pro'
                    ? 'krama-shimmer-btn bg-slate-950 text-white hover:bg-slate-800'
                    : 'border border-slate-200 bg-slate-50 hover:bg-slate-950 hover:text-white text-slate-900'
                    }`}
                >
                  {`Start ${plan.name}`}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export const DocumentationPage: React.FC<PublicPageBaseProps> = ({
  onBackHome,
  onNavigateView,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyBlock = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const quickstartPy = `from krama import Krama, EnsembleForecaster

# 1. Structural model + PELT breaks + Pseudo-Huber loss
model = Krama(
  changepoint_method="pelt",
  robust=True,
  interval_width=0.90,
)
model.fit(df)  # columns: ds, y
forecast = model.predict(periods=45)

# 2. Or blend multi-family engines via convex stacking
ens = EnsembleForecaster(val_fraction=0.15)
ens.fit(df)
print(ens.weights_, ens.predict(45).head())`;

  const restSnippet = `# Provision tenant & receive API key
curl -X POST https://krama.anagatam.workers.dev/v1/tenants \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Quant Team",
    "email": "team@firm.com",
    "password": "StrongPassword123!",
    "plan": "pro"
  }'

# Run audited forecast via API key
curl -X POST https://krama.anagatam.workers.dev/v1/forecast \\
  -H "X-API-Key: $KRAMA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"periods":30,"data":[{"ds":"2026-01-01","y":102.4},{"ds":"2026-01-02","y":108.1}]}'`;

  return (
    <section className="pt-12 pb-20 sm:pt-16 sm:pb-24 bg-white min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 hover:text-slate-950 mb-8 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>

        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-50 border border-slate-200 font-mono text-[11px] uppercase tracking-wider text-slate-600 mb-4">
            DOCUMENTATION &amp; API REFERENCE
          </div>
          <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] tracking-[-0.03em] leading-[1.12] mb-3.5">
            Developer Guides &amp; Endpoint Contracts
          </h1>
          <p className="text-[16px] sm:text-[18px] text-slate-600 leading-relaxed">
            Everything needed to run Krama locally in Python or integrate our multi-tenant Cloudflare edge REST endpoints.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 auto-rows-fr gap-6 mb-12">
          {[
            { id: 'py', title: 'Python Library Quickstart', file: 'quickstart.py', code: quickstartPy },
            { id: 'rest', title: 'Multi-Tenant SaaS REST API', file: 'api_calls.sh', code: restSnippet },
          ].map((blk) => (
            <div key={blk.id} className="trata-box-container h-full min-w-0">
              <div className="group/card trata-box p-6 bg-[#FAFAFC] h-full flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/[0.06] shrink-0">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold text-black">
                    <Terminal className="w-4 h-4" />
                    <span>{blk.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyBlock(blk.id, blk.code)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-black/10 font-mono text-[10.5px] cursor-pointer"
                  >
                    {copiedKey === blk.id ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === blk.id ? 'Copied' : blk.file}</span>
                  </button>
                </div>
                <PythonCodeBlock
                  code={blk.code}
                  filename={blk.file}
                  compact={false}
                  showHeader={false}
                  className="flex-1"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="trata-box-container">
          <div className="trata-box overflow-hidden">
            <div className="px-6 py-4 bg-[#FAFAFC] border-b border-black/[0.08] flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-black">
                Cloud REST API Directory (`/v1/*`)
              </h2>
              <button
                type="button"
                onClick={() => onNavigateView('signup')}
                className="trata-cta-btn bg-black text-white px-4 py-1.5 rounded-full text-xs cursor-pointer"
              >
                <span>Get API Key</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#EAEAEA] text-[#888888] bg-white">
                    <th className="py-3 px-6">Method &amp; Route</th>
                    <th className="py-3 px-6">Role Required</th>
                    <th className="py-3 px-6">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F0F0]">
                  {[
                    ['POST /v1/tenants', 'Public', 'Register organization tenant & receive initial API key'],
                    ['POST /v1/auth/token', 'Public', 'Exchange email & password for HS256 Bearer JWT'],
                    ['POST /v1/datasets', 'Analyst+', 'Validate and persist observation dataset in D1'],
                    ['POST /v1/forecast', 'Analyst+', 'Fit model & generate forecast + conformal bounds'],
                    ['POST /v1/global/forecast', 'Analyst+', 'Multi-series batch glocal forecast across series'],
                    ['POST /v1/hierarchical/forecast', 'Analyst+', 'Coherent hierarchical reconciliation (MinT/Bottom-Up)'],
                    ['POST /v1/models/train', 'Analyst+', 'Train and store reusable pure-JSON model artifact'],
                    ['POST /v1/backtest', 'Analyst+', 'Run expanding, sliding, or walk-forward cross-validation'],
                    ['POST /v1/detect/anomalies', 'Analyst+', 'Flag residual spikes using robust MAD z-scores'],
                    ['POST /v1/detect/changepoints', 'Analyst+', 'Extract structural break indices & segments (PELT/BinSeg)'],
                    ['POST /v1/api-keys', 'Admin', 'Mint, rotate, or revoke scoped API keys with optional expiry'],
                    ['GET /v1/audit', 'Viewer+', 'Export & verify tamper-evident SHA-256 hash chain'],
                  ].map(([route, role, desc]) => (
                    <tr key={route} className="hover:bg-[#FAFAFA]">
                      <td className="py-3 px-6 font-bold text-black">{route}</td>
                      <td className="py-3 px-6 text-[#666666]">{role}</td>
                      <td className="py-3 px-6 text-[#444444] font-sans">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const ResearchPage: React.FC<PublicPageBaseProps> = ({
  onBackHome,
  onNavigateView,
}) => {
  const papers = [
    {
      code: 'KRAMA-01',
      title: 'Regularized Generalized Additive State-Space Forecasting via L-BFGS-B',
      summary:
        'Replaces slow MCMC sampling with deterministic Laplace-prior MAP optimization over piecewise growth slopes, sparse changepoints, and orthogonal Fourier harmonics.',
      highlights: [
        'Joint additive & scale-invariant multiplicative formulations',
        'Logistic growth bounding via capacity cap & floor constraints',
        'Exact analytical gradients for rapid convergence under 150ms',
      ],
    },
    {
      code: 'KRAMA-02',
      title: 'Exact PELT Structural Break Detection for Non-Stationary Trend Shifts',
      summary:
        'Applies Pruned Exact Linear Time dynamic programming with linear cost models to pinpoint abrupt regime changes near the tail of the training horizon.',
      highlights: [
        'Eliminates static uniformly spaced changepoint blind spots',
        'Prevents trend overshoot on post-break holdout horizons',
        'Validated across late-break production series (up to 6.2x MAE gain)',
      ],
    },
    {
      code: 'KRAMA-03',
      title: 'Pseudo-Huber Robustness & Distribution-Free Split Conformal Prediction',
      summary:
        'Combines smooth convex Huber loss during point estimation with out-of-sample conformal residual calibration to guarantee target finite-sample coverage.',
      highlights: [
        'Insulates baseline slope estimates against 4σ+ training outliers',
        'Maintains strict 90% empirical coverage without Gaussian normality',
        'Cuts Winkler interval penalty score from 19.9 down to 6.0 under contamination',
      ],
    },
  ];

  return (
    <section className="pt-12 pb-20 sm:pt-16 sm:pb-24 bg-white min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-10">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 hover:text-slate-950 mb-8 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </button>

        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-50 border border-slate-200 font-mono text-[11px] uppercase tracking-wider text-slate-600 mb-4">
            RESEARCH &amp; METHODOLOGY
          </div>
          <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] tracking-[-0.03em] leading-[1.12] mb-3.5">
            Mathematical Foundations of Krama
          </h1>
          <p className="text-[16px] sm:text-[18px] text-slate-600 leading-relaxed">
            Design notes detailing our structural state-space solvers, conformal calibration, and cross-validated ensembles.
          </p>
        </div>

        <div className="space-y-6">
          {papers.map((p) => (
            <div key={p.code} className="trata-box-container">
              <div className="trata-box p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 font-mono text-xs">
                  <span className="px-2.5 py-0.5 rounded bg-[#FFF3B0] font-bold text-slate-950">
                    {p.code}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Technical Monograph</span>
                  </span>
                </div>
                <h2 className="font-sans font-bold text-xl sm:text-2xl text-slate-950 mb-2">{p.title}</h2>
                <p className="text-[14.5px] text-slate-600 leading-relaxed mb-4">{p.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 auto-rows-fr">
                  {p.highlights.map((h) => (
                    <div
                      key={h}
                      className="h-full flex items-center p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs font-mono text-slate-800"
                    >
                      {h}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => onNavigateView('signup')}
            className="trata-cta-btn bg-black text-white px-7 py-3.5 rounded-full text-sm cursor-pointer"
          >
            <span>Test Methods Live in Krama Workspace</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};

interface AuthPageProps extends PublicPageBaseProps {
  mode: 'signin' | 'signup';
  initialPlan?: 'free' | 'pro' | 'enterprise';
  onAuthenticated: (session: AuthSession) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  mode,
  initialPlan = 'pro',
  onBackHome,
  onNavigateView,
  onAuthenticated,
}) => {
  const [authTab, setAuthTab] = useState<'credentials' | 'apikey'>('credentials');
  const [subStep, setSubStep] = useState<'form' | 'verify' | 'forgot'>('form');
  const [orgName, setOrgName] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [emailAvail, setEmailAvail] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [plan, setPlan] = useState<'free' | 'pro' | 'enterprise'>(initialPlan);
  const [apiKeyInput, setApiKeyInput] = useState('');

  // Verify email & password reset state
  const [pendingSession, setPendingSession] = useState<AuthSession | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyPreview, setVerifyPreview] = useState<string | null>(null);
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Live Cloud API status
  const [backendStatus, setBackendStatus] = useState<{ online: boolean; version?: string; url: string }>({
    online: false,
    url: getApiBaseUrl() || 'same-origin',
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    setSubStep('form');
    setError(null);
    setInfoMsg(null);
  }, [mode]);

  useEffect(() => {
    let active = true;
    void checkLiveBackendHealth().then((res) => {
      if (active) setBackendStatus(res);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCheckEmail = async () => {
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@') || !backendStatus.online) {
      setEmailAvail('idle');
      return;
    }
    setEmailAvail('checking');
    const res = await safeFetchJson('/v1/auth/check-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleaned }),
    });
    if (res.ok) {
      setEmailAvail(res.data.available ? 'available' : 'taken');
    } else {
      setEmailAvail('idle');
    }
  };

  const passwordStrength = (() => {
    if (!password) return { label: '', cls: '' };
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
    if (/[0-9!@#$%^&*_-]/.test(password)) score += 1;
    if (score >= 3) return { label: 'Strong', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (score === 2) return { label: 'Fair', cls: 'text-amber-700 bg-amber-50 border-amber-200' };
    return { label: 'Weak', cls: 'text-rose-700 bg-rose-50 border-rose-200' };
  })();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    setBusy(true);
    try {
      const res = await safeFetchJson('/v1/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: orgName.trim(),
          full_name: fullName.trim() || undefined,
          email: email.trim(),
          password,
          plan,
        }),
      });
      if (res.ok) {
        const createdSession: AuthSession = {
          tenantId: res.data.tenant_id,
          email: res.data.email,
          name: res.data.name,
          plan: res.data.plan,
          apiKey: res.data.api_key,
          cookieAuth: true,
          role: 'admin',
          isDemo: false,
        };
        setPendingSession(createdSession);
        setVerifyPreview(res.data.verification_code_preview ?? null);
        setSubStep('verify');
        setInfoMsg(
          res.data.verification_sent
            ? `Verification code emailed to ${res.data.email}.`
            : `Account created! Enter the 6-digit verification code below or open your API Portal.`
        );
        return;
      }
      if (res.unavailable) {
        throw new Error(
          'Unable to reach Krama Cloud API right now. Please check your connection and try again.'
        );
      }
      throw new Error(res.detail || 'Signup failed');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const targetEmail = pendingSession?.email ?? email.trim();
      const res = await safeFetchJson('/v1/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, code: verifyCode.trim() }),
      });
      if (!res.ok) throw new Error(res.detail || 'Verification failed');
      if (pendingSession) {
        onAuthenticated(pendingSession);
      } else {
        setInfoMsg('Email verified! You can now sign in.');
        setSubStep('form');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfoMsg(null);
    try {
      if (authTab === 'apikey') {
        const res = await safeFetchJson('/v1/auth/me', {
          headers: { 'X-API-Key': apiKeyInput.trim() },
        });
        if (res.ok) {
          onAuthenticated({
            tenantId: res.data.tenant_id,
            email: res.data.email || 'workspace@krama.local',
            plan: res.data.plan || 'free',
            apiKey: apiKeyInput.trim(),
            role: (res.data.role as AuthSession['role']) || 'analyst',
            isDemo: false,
          });
          return;
        }
        if (res.unavailable) {
          throw new Error('Unable to reach Krama Cloud API right now. Check your network and try again.');
        }
        throw new Error(res.detail || 'Invalid API Key');
      } else {
        const res = await safeFetchJson('/v1/auth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        if (res.ok) {
          const uRes = await safeFetchJson('/v1/usage', {
            headers: { Authorization: `Bearer ${res.data.access_token}` },
          });
          onAuthenticated({
            tenantId: res.data.tenant_id,
            email: email.trim(),
            plan: uRes.ok ? (uRes.data.plan ?? 'free') : 'free',
            cookieAuth: true,
            role: res.data.role,
            isDemo: false,
          });
          return;
        }
        if (res.unavailable) {
          throw new Error('Unable to reach Krama Cloud API right now. Check your network and try again.');
        }
        throw new Error(res.detail || 'Invalid credentials');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!resetSent) {
        const res = await safeFetchJson('/v1/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim() }),
        });
        if (!res.ok) throw new Error(res.detail || 'Unable to send reset code');
        if (res.data.email_delivery_configured !== false) {
          setResetSent(true);
        }
        setVerifyPreview(res.data.preview_code ?? null);
        setInfoMsg(res.data.message);
      } else {
        const res = await safeFetchJson('/v1/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), code: resetCode.trim(), new_password: resetNewPass }),
        });
        if (!res.ok) throw new Error(res.detail || 'Reset failed');
        setInfoMsg('Password updated cleanly! Please sign in with your new password.');
        setResetSent(false);
        setSubStep('form');
        onNavigateView('signin');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="py-12 sm:py-16 bg-white min-h-[82vh] flex flex-col justify-center">
      <div className="max-w-xl mx-auto px-6 w-full">
        <div className="flex items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 hover:text-slate-950 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono text-[10.5px] ${backendStatus.online
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${backendStatus.online ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
            />
            <span>{backendStatus.online ? 'Cloud API Online' : 'Connecting Cloud API'}</span>
          </span>
        </div>

        <div className="trata-box-container">
          <div className="trata-box p-7 sm:p-9 bg-white">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-black/[0.06]">
              <div>
                <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  KRAMA APPLICATION WORKSPACE
                </div>
                <h1 className="font-sans font-bold text-2xl text-[#111111] mt-1">
                  {subStep === 'verify'
                    ? 'Verify Your Work Email'
                    : subStep === 'forgot'
                      ? 'Reset Workspace Password'
                      : mode === 'signup'
                        ? 'Create Your Account'
                        : 'Sign In to Workspace'}
                </h1>
              </div>
              {subStep === 'verify' ? (
                <MailCheck className="w-5 h-5 text-emerald-600" />
              ) : (
                <Lock className="w-5 h-5 text-[#111111]" />
              )}
            </div>

            {error && (
              <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 font-mono text-xs text-rose-700 leading-relaxed">
                {error}
              </div>
            )}

            {infoMsg && (
              <div className="mb-5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 font-mono text-xs text-emerald-800 leading-relaxed">
                {infoMsg}
              </div>
            )}

            {subStep === 'verify' ? (
              <form onSubmit={handleVerifyEmail} className="space-y-4">
                {pendingSession?.apiKey && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 font-mono text-xs space-y-1">
                    <div className="font-bold text-slate-950">Save Your Workspace API Key (Shown Once):</div>
                    <div className="break-all text-slate-800">{pendingSession.apiKey}</div>
                  </div>
                )}
                {verifyPreview && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-700">
                    Verification code (auto-preview while email delivery is unconfigured): <strong className="text-slate-950">{verifyPreview}</strong>
                  </div>
                )}
                <div>
                  <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                    6-DIGIT VERIFICATION CODE
                  </label>
                  <input
                    required
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-mono text-sm focus:outline-none focus:border-slate-950"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="krama-shimmer-btn w-full bg-slate-950 text-white py-3 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Verifying...' : 'Verify Email & Open API Portal'}
                </button>
                {pendingSession && (
                  <button
                    type="button"
                    onClick={() => onAuthenticated(pendingSession)}
                    className="w-full py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Skip Verification for Now → Open API Portal
                  </button>
                )}
              </form>
            ) : subStep === 'forgot' ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                    REGISTERED EMAIL
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                  />
                </div>
                {resetSent && (
                  <>
                    {verifyPreview && (
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-700">
                        Dev reset code: <strong className="text-slate-950">{verifyPreview}</strong>
                      </div>
                    )}
                    <div>
                      <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                        6-DIGIT RESET CODE
                      </label>
                      <input
                        required
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value)}
                        placeholder="123456"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-mono text-sm focus:outline-none focus:border-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                        NEW PASSWORD (MIN 8 CHARS)
                      </label>
                      <input
                        required
                        minLength={8}
                        type="password"
                        value={resetNewPass}
                        onChange={(e) => setResetNewPass(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                      />
                    </div>
                  </>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="krama-shimmer-btn w-full bg-slate-950 text-white py-3 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Processing...' : resetSent ? 'Confirm Password Reset' : 'Send Reset Code'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubStep('form');
                    setResetSent(false);
                  }}
                  className="w-full text-center font-mono text-xs text-slate-600 hover:text-slate-950 cursor-pointer"
                >
                  ← Back to Sign In
                </button>
              </form>
            ) : (
              <>
                {mode === 'signin' && (
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs mb-5">
                    <button
                      type="button"
                      onClick={() => setAuthTab('credentials')}
                      className={`flex-1 py-1.5 rounded-md font-semibold cursor-pointer ${authTab === 'credentials' ? 'bg-slate-950 text-white' : 'text-slate-600'
                        }`}
                    >
                      Email &amp; Password (JWT)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthTab('apikey')}
                      className={`flex-1 py-1.5 rounded-md font-semibold cursor-pointer ${authTab === 'apikey' ? 'bg-slate-950 text-white' : 'text-slate-600'
                        }`}
                    >
                      Tenant API Key
                    </button>
                  </div>
                )}

                {mode === 'signup' ? (
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                          ORGANIZATION / WORKSPACE
                        </label>
                        <input
                          required
                          minLength={2}
                          value={orgName}
                          onChange={(e) => setOrgName(e.target.value)}
                          placeholder="Acme Quantitative"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                          YOUR FULL NAME
                        </label>
                        <input
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ada Lovelace"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-mono text-[11px] font-bold text-slate-700">
                          WORK EMAIL
                        </label>
                        {emailAvail === 'available' && (
                          <span className="font-mono text-[10.5px] text-emerald-700 font-semibold">✓ Available</span>
                        )}
                        {emailAvail === 'taken' && (
                          <span className="font-mono text-[10.5px] text-rose-600 font-semibold">Already registered</span>
                        )}
                      </div>
                      <input
                        required
                        type="email"
                        placeholder="you@company.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setEmailAvail('idle');
                        }}
                        onBlur={() => void handleCheckEmail()}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-mono text-[11px] font-bold text-slate-700">
                            PASSWORD
                          </label>
                          {passwordStrength.label && (
                            <span className={`px-1.5 py-0.5 rounded border font-mono text-[9.5px] font-bold ${passwordStrength.cls}`}>
                              {passwordStrength.label}
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            required
                            type={showPass ? 'text' : 'password'}
                            minLength={8}
                            placeholder="Min 8 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-3.5 pr-9 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass((v) => !v)}
                            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                            aria-label="Toggle password visibility"
                          >
                            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                          CONFIRM PASSWORD
                        </label>
                        <input
                          required
                          type={showPass ? 'text' : 'password'}
                          minLength={8}
                          placeholder="Re-enter password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                        PLAN TIER
                      </label>
                      <select
                        value={plan}
                        onChange={(e) => setPlan(e.target.value as 'free' | 'pro' | 'enterprise')}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-mono text-xs bg-white focus:outline-none focus:border-slate-950"
                      >
                        <option value="free">Krama Open ($0 / mo · 500 forecasts / mo)</option>
                        <option value="pro">Krama Pro ($3 / ₹250 mo · 25,000 forecasts / mo)</option>
                      </select>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 accent-slate-950"
                      />
                      <span>
                        I agree to the{' '}
                        <button type="button" onClick={() => onNavigateView('terms')} className="underline font-medium text-slate-900">
                          Terms of Service
                        </button>{' '}
                        and{' '}
                        <button type="button" onClick={() => onNavigateView('privacy')} className="underline font-medium text-slate-900">
                          Privacy Policy
                        </button>
                        .
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={busy || emailAvail === 'taken'}
                      className="krama-shimmer-btn w-full bg-slate-950 hover:bg-slate-800 text-white py-3 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {busy ? 'Creating Account...' : 'Create Workspace Account'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSignIn} className="space-y-4">
                    {authTab === 'credentials' ? (
                      <>
                        <div>
                          <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                            WORK EMAIL
                          </label>
                          <input
                            required
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block font-mono text-[11px] font-bold text-slate-700">
                              PASSWORD
                            </label>
                            <button
                              type="button"
                              onClick={() => setSubStep('forgot')}
                              className="font-mono text-[10.5px] text-slate-600 hover:text-slate-950 underline cursor-pointer"
                            >
                              Forgot password?
                            </button>
                          </div>
                          <input
                            required
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-black/15 font-sans text-sm focus:outline-none focus:border-slate-950"
                          />
                        </div>
                      </>
                    ) : (
                      <div>
                        <label className="block font-mono text-[11px] font-bold text-slate-700 mb-1">
                          X-API-KEY TOKEN
                        </label>
                        <div className="relative">
                          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                          <input
                            required
                            placeholder="krm_live_..."
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-black/15 font-mono text-xs focus:outline-none focus:border-slate-950"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="krama-shimmer-btn w-full bg-slate-950 hover:bg-slate-800 text-white py-3 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {busy ? 'Authenticating...' : 'Sign In to API Portal'}
                    </button>
                  </form>
                )}

                <div className="mt-6 pt-5 border-t border-black/[0.08]">
                  <div className="text-center font-sans text-xs text-slate-600">
                    {mode === 'signup' ? (
                      <>
                        Already have an account?{' '}
                        <button
                          type="button"
                          onClick={() => onNavigateView('signin')}
                          className="font-semibold text-slate-950 underline cursor-pointer"
                        >
                          Sign In
                        </button>
                      </>
                    ) : (
                      <>
                        Need a new tenant account?{' '}
                        <button
                          type="button"
                          onClick={() => onNavigateView('signup')}
                          className="font-semibold text-slate-950 underline cursor-pointer"
                        >
                          Create Account
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
