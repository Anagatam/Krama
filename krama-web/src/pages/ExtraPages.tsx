import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  FileText,
  Layers,
  Lock,
  Mail,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { AppView, FORECASTING_MODELS, INDUSTRY_APPLICATIONS } from '../data/kramaData';
import { safeFetchJson } from '../data/kramaSandboxApi';
import { KramaChartGallery } from '../components/KramaChartGallery';
import { PythonCodeBlock } from '../components/PythonCodeBlock';

interface SubPageProps {
  onBackHome: () => void;
  onNavigateView: (v: AppView, focusId?: string) => void;
  focusId?: string | null;
}

const PageShell: React.FC<{
  kicker: string;
  title: string;
  subtitle: string;
  onBackHome: () => void;
  controls?: React.ReactNode;
  children: React.ReactNode;
}> = ({ kicker, title, subtitle, onBackHome, controls, children }) => (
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

      <div className="mb-12">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-50 border border-slate-200 font-mono text-[11px] uppercase tracking-wider text-slate-600 mb-4">
            {kicker}
          </div>
          <h1 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl text-[#111111] tracking-[-0.03em] leading-[1.12] mb-3.5">
            {title}
          </h1>
          <p className="text-[16px] sm:text-[18px] text-slate-600 leading-relaxed">{subtitle}</p>
        </div>
        {controls && <div className="mt-7">{controls}</div>}
      </div>

      {children}
    </div>
  </section>
);

export const ModelsPage: React.FC<SubPageProps> = ({ onBackHome, onNavigateView, focusId }) => {
  const validFocus = focusId && FORECASTING_MODELS.some((m) => m.id === focusId) ? focusId : 'all';
  const [selectedId, setSelectedId] = useState<string>(validFocus);

  useEffect(() => {
    setSelectedId(focusId && FORECASTING_MODELS.some((m) => m.id === focusId) ? focusId : 'all');
  }, [focusId]);

  const items = selectedId === 'all' ? FORECASTING_MODELS : FORECASTING_MODELS.filter((m) => m.id === selectedId);

  const modelControls = (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => {
          setSelectedId('all');
          onNavigateView('models');
        }}
        className={`px-3.5 py-1.5 rounded-full font-mono text-xs cursor-pointer transition-all ${
          selectedId === 'all'
            ? 'bg-slate-950 text-white font-semibold'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
        }`}
      >
        All Models ({FORECASTING_MODELS.length})
      </button>
      {FORECASTING_MODELS.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => {
            setSelectedId(m.id);
            onNavigateView('models', m.id);
          }}
          className={`px-3.5 py-1.5 rounded-full font-mono text-xs cursor-pointer transition-all ${
            selectedId === m.id
              ? 'bg-slate-950 text-white font-semibold'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          {m.name}
        </button>
      ))}
    </div>
  );

  return (
    <PageShell
      kicker="FORECASTING ENGINES"
      title="Ten specialized engines behind one unified Python facade."
      subtitle="Switch seamlessly between structural L-BFGS-B state-space, Kalman UCM filters, Skip-MLP AR-Net neural layers, gradient-boosted residual trees, ETS/Theta, sparse SBA/TSB, hierarchical MinT, and optional foundation adapters."
      onBackHome={onBackHome}
      controls={modelControls}
    >
      <div className={items.length === 1 ? 'w-full max-w-[590px] mx-auto' : 'grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-6'}>
        {items.map((model) => (
          <div
            key={model.id}
            className="trata-box-container h-full flex flex-col"
          >
            <div className="group/card trata-box p-5 h-full flex-1 flex flex-col justify-between gap-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-slate-900 uppercase">
                    <Cpu className="w-3.5 h-3.5" />
                    {model.badge}
                  </span>
                  <span className="font-mono text-[10.5px] text-slate-400">{model.id}</span>
                </div>
                <h2 className="font-sans font-bold text-lg text-slate-950 mb-1.5">{model.name}</h2>
                <p className="text-[13px] text-slate-600 leading-snug min-h-[54px] mb-3">{model.summary}</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {model.specs.map((spec) => (
                    <li key={spec} className="flex items-center gap-1.5 text-[12px] text-slate-800">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <PythonCodeBlock
                code={model.snippet}
                filename={`${model.id}_example.py`}
                compact
              />
            </div>
          </div>
        ))}
      </div>

      <div className={`mt-10 flex flex-wrap gap-3 ${items.length === 1 ? 'justify-center' : ''}`}>
        <button
          type="button"
          onClick={() => onNavigateView('benchmarks')}
          className="krama-shimmer-btn px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
        >
          View Live Benchmarks
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('api')}
          className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-900 text-xs font-semibold cursor-pointer transition-colors"
        >
          Explore REST API /v1 Reference
        </button>
      </div>
    </PageShell>
  );
};

export const ApiReferencePage: React.FC<SubPageProps> = ({ onBackHome, onNavigateView }) => {
  const endpoints = [
    {
      method: 'POST',
      path: '/v1/forecast',
      desc: 'Synchronous single-series forecast across all 8 Krama engines with variance transforms and split conformal bounds.',
      sample: `curl -X POST https://krama.anagatam.workers.dev/v1/forecast \\
  -H "X-API-Key: krm_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"periods": 14, "config": {"model_type": "krama", "robust": true}, "data": [{"ds":"2026-01-01","y":100},{"ds":"2026-01-02","y":104}]}'`,
    },
    {
      method: 'POST',
      path: '/v1/global/forecast',
      desc: 'Glocal multi-series batch forecasting: learns shared dynamics across related SKUs or tickers while preserving local scale.',
      sample: `curl -X POST https://krama.anagatam.workers.dev/v1/global/forecast \\
  -H "X-API-Key: krm_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"periods": 14, "series": {"sku_a": [{"ds":"2026-01-01","y":102},{"ds":"2026-01-02","y":106}], "sku_b": [{"ds":"2026-01-01","y":44},{"ds":"2026-01-02","y":47}]}}'`,
    },
    {
      method: 'POST',
      path: '/v1/hierarchical/forecast',
      desc: 'Coherent hierarchical reconciliation (MinT / Bottom-Up) ensuring SKU -> Store -> Region -> Total rollups sum identically.',
      sample: `curl -X POST https://krama.anagatam.workers.dev/v1/hierarchical/forecast \\
  -H "X-API-Key: krm_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"hierarchy": {"Total": ["North", "South"]}, "bottom_series": {"North": [...], "South": [...]}, "method": "mint", "periods": 14}'`,
    },
    {
      method: 'POST',
      path: '/v1/detect/anomalies',
      desc: 'Flags point spikes using MAD-normalized robust structural residuals and customizable z-score thresholds.',
      sample: `curl -X POST https://krama.anagatam.workers.dev/v1/detect/anomalies \\
  -H "X-API-Key: krm_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"z_threshold": 3.5, "data": [{"ds":"2026-01-01","y":100},{"ds":"2026-01-02","y":285}]}'`,
    },
    {
      method: 'POST',
      path: '/v1/detect/changepoints',
      desc: 'Extracts structural regime breaks and piecewise linear segment intervals via pruned PELT/BinSeg search.',
      sample: `curl -X POST https://krama.anagatam.workers.dev/v1/detect/changepoints \\
  -H "X-API-Key: krm_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"method": "pelt", "penalty": 0.2, "data": [...]}'`,
    },
    {
      method: 'POST',
      path: '/v1/backtest',
      desc: 'Expanding or sliding cross-validation returning MAE, RMSE, MAPE, skill vs naive, conformal coverage, and horizon metrics.',
      sample: `curl -X POST https://krama.anagatam.workers.dev/v1/backtest \\
  -H "X-API-Key: krm_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"initial": 20, "horizon": 7, "period": 7, "strategy": "expanding", "data": [...], "config": {"model_type": "krama"}}'`,
    },
    {
      method: 'POST',
      path: '/v1/models/train & /v1/models/{id}/predict',
      desc: 'Trains and persists pure-JSON model weights in Cloudflare D1 (zero pickle) with SHA-256 tamper-evident audit logging.',
      sample: `curl -X POST https://krama.anagatam.workers.dev/v1/models/train \\
  -H "X-API-Key: krm_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{"name": "prod-demand", "data": [...], "config": {"model_type": "krama"}}'`,
    },
    {
      method: 'GET',
      path: '/v1/usage & /v1/audit',
      desc: 'Inspect real-time monthly quota consumption, rate ceilings, and the SHA-256 tamper-evident audit hash chain.',
      sample: `curl -X GET https://krama.anagatam.workers.dev/v1/audit \\
  -H "X-API-Key: krm_live_..."`,
    },
  ];

  return (
    <PageShell
      kicker="REST API REFERENCE"
      title="Production /v1 endpoints for real-time & batch intelligence."
      subtitle="Live at https://krama.anagatam.workers.dev with interactive /docs Swagger UI, multi-tenant RBAC, monthly quota enforcement, rate limiting, and SHA-256 audit trails."
      onBackHome={onBackHome}
    >
      <div className="space-y-6">
        {endpoints.map((ep) => (
          <div key={ep.path} className="trata-box-container min-w-0">
            <div className="group/card trata-box p-6">
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <span className="px-2.5 py-0.5 rounded bg-slate-950 text-white font-mono text-[10.5px] font-bold">
                  {ep.method}
                </span>
                <code className="font-mono text-[13px] font-bold text-slate-950">{ep.path}</code>
              </div>
              <p className="text-[13.5px] text-slate-600 mb-3.5 leading-snug">{ep.desc}</p>
              <PythonCodeBlock code={ep.sample} language="curl" compact showHeader={false} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onNavigateView('signup')}
          className="krama-shimmer-btn px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
        >
          Open Developer API Portal
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('docs')}
          className="px-5 py-2.5 rounded-full border border-slate-200 bg-white hover:border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
        >
          Read Python SDK Docs
        </button>
      </div>
    </PageShell>
  );
};

export const BenchmarksPage: React.FC<SubPageProps> = ({ onBackHome, onNavigateView }) => {
  const suites = [
    {
      title: 'Scenario 1: Multi-Seasonal Daily (Trend + Weekly + Yearly, train=584d, test=146d)',
      rows: [
        { rank: '1', model: 'Krama (AI Pro: Neural+Robust+Conf)', fit: '117.8 ms', mae: '1.537', rmse: '1.906', cov: '98%' },
        { rank: '2', model: 'Krama (Base MAP)', fit: '30.0 ms', mae: '1.539', rmse: '1.912', cov: '75%' },
        { rank: '3', model: 'Krama RidgeAR', fit: '1.6 ms', mae: '1.539', rmse: '1.917', cov: '97%' },
        { rank: '4', model: 'NeuralKramaModel', fit: '280.0 ms', mae: '1.541', rmse: '1.914', cov: '98%' },
        { rank: '—', model: 'External: Statsmodels Theta', fit: '10.1 ms', mae: '2.841', rmse: '3.620', cov: '100%' },
        { rank: '—', model: 'External: Sklearn HistGBR (Lags)', fit: '345.8 ms', mae: '3.611', rmse: '4.392', cov: '76%' },
        { rank: '—', model: 'External: Meta Prophet (CmdStan)', fit: '149.4 ms', mae: '7.764', rmse: '10.288', cov: '38%' },
      ],
    },
    {
      title: 'Scenario 2: Regime Changepoint + Nonlinear AR + ±40 Outlier Spikes (train=310d, test=55d)',
      rows: [
        { rank: '1', model: 'NeuralKramaModel (Multi-Horizon)', fit: '189.9 ms', mae: '0.464', rmse: '0.600', cov: '100%' },
        { rank: '2', model: 'AutoKrama (Top-3 Ensemble)', fit: '1,802.7 ms', mae: '0.469', rmse: '0.608', cov: '98%' },
        { rank: '3', model: 'BoostedKramaModel (Detrended HistGBDT)', fit: '653.3 ms', mae: '0.482', rmse: '0.629', cov: '96%' },
        { rank: '—', model: 'External: Meta Prophet (CmdStan)', fit: '53.8 ms', mae: '0.697', rmse: '0.859', cov: '100%' },
        { rank: '—', model: 'External: Statsmodels ARIMA(2,1,2)', fit: '67.2 ms', mae: '6.320', rmse: '7.387', cov: '67%' },
      ],
    },
    {
      title: 'Scenario 3: Messy Data with 10% Missing NaNs (train=250d, test=50d)',
      rows: [
        { rank: '1', model: 'AutoKrama (Best Winner)', fit: '1,088.7 ms', mae: '1.381', rmse: '1.682', cov: '90%' },
        { rank: '2', model: 'BoostedKramaModel', fit: '653.3 ms', mae: '2.229', rmse: '2.736', cov: '100%' },
        { rank: '3', model: 'NeuralKramaModel', fit: '171.6 ms', mae: '2.273', rmse: '2.742', cov: '100%' },
        { rank: '—', model: 'External: Statsmodels ARIMA(2,1,2)', fit: '91.1 ms', mae: '3.390', rmse: '4.043', cov: '100%' },
        { rank: '—', model: 'External: Meta Prophet (CmdStan)', fit: '46.1 ms', mae: '4.195', rmse: '4.919', cov: '66%' },
      ],
    },
  ];

  return (
    <PageShell
      kicker="EMPIRICAL BENCHMARKS & VISUALIZATIONS"
      title="Head-to-head accuracy vs. Prophet, ARIMA, Theta & scikit-learn."
      subtitle="Observed out-of-sample holdout results across multi-seasonal, broken-regime outlier, and missing-data stress benchmarks alongside Krama's interactive visual suite."
      onBackHome={onBackHome}
    >
      <KramaChartGallery />
      <div className="space-y-8">
        {suites.map((suite) => (
          <div key={suite.title} className="trata-box-container">
            <div className="trata-box overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-[#FAFBFD] font-mono text-xs font-bold text-slate-900">
                {suite.title}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] text-slate-500 uppercase bg-white">
                      <th className="py-3 px-5">Rank</th>
                      <th className="py-3 px-5">Model</th>
                      <th className="py-3 px-5">Fit Time</th>
                      <th className="py-3 px-5">MAE</th>
                      <th className="py-3 px-5">RMSE</th>
                      <th className="py-3 px-5">80% Coverage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {suite.rows.map((r) => {
                      const isExt = r.model.startsWith('External:');
                      return (
                        <tr key={r.model} className={isExt ? 'bg-slate-50/70 text-slate-600' : 'bg-white text-slate-950 font-semibold'}>
                          <td className="py-3 px-5">{r.rank}</td>
                          <td className="py-3 px-5">{r.model}</td>
                          <td className="py-3 px-5">{r.fit}</td>
                          <td className={`py-3 px-5 ${r.rank === '1' ? 'bg-emerald-50 text-emerald-800' : ''}`}>{r.mae}</td>
                          <td className="py-3 px-5">{r.rmse}</td>
                          <td className="py-3 px-5">{r.cov}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-10">
        <button
          type="button"
          onClick={() => onNavigateView('models')}
          className="krama-shimmer-btn px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
        >
          Inspect Model Architectures
        </button>
      </div>
    </PageShell>
  );
};

export const ReleasesPage: React.FC<SubPageProps> = ({ onBackHome }) => {
  const releases = [
    {
      version: 'v1.0.0',
      date: '2026-12-02',
      title: 'Krama 1.0 GA: Kalman State-Space, Neural AR-Net, AutoKrama & ChartEngine',
      highlights: [
        'Added KalmanStateSpaceModel: Harvey Unobserved Components state-space solver with Huber innovation gating and hinge-guarded annual harmonic detection.',
        'Added NeuralKramaModel (Skip-MLP AR-Net with AdamW + cosine annealing, Pinball quantile heads, and glocal fit_global()) & FoundationModelAdapter (Chronos/TimesFM bridge).',
        'Added AutoKrama router, BoostedKramaModel (detrended HistGBDT), IntermittentDemandModel (Croston/SBA/TSB), HierarchicalForecaster (MinT/OLS), and DriftMonitor.',
        'Added interactive 11-chart Plotly ChartEngine, Diebold-Mariano tests, skill_score_vs_naive, and FastAPI routes POST /v1/global/forecast & /v1/hierarchical/forecast.',
      ],
    },
    {
      version: 'v0.9.0',
      date: '2026-11-15',
      title: 'Structural MAP Core, 4-Model Ensemble & Multi-Tenant SaaS Engine',
      highlights: [
        'Pure NumPy/SciPy L-BFGS-B joint MAP structural solver with zero C++ or Stan compilation overhead.',
        'Exact O(n) PELT & Binary Segmentation structural break detection with Pseudo-Huber outlier immunity.',
        'Multi-tenant FastAPI console with PBKDF2 auth, JWT/API keys, quota ledger, async jobs, and SHA-256 tamper-evident audit trails.',
      ],
    },
  ];

  return (
    <PageShell
      kicker="RELEASE NOTES"
      title="Engine milestones, AI upgrades, and API changelog."
      subtitle="Every release is regression-tested across 163+ unit, SaaS, and real-world forecasting scenario tests."
      onBackHome={onBackHome}
    >
      <div className="space-y-6">
        {releases.map((rel) => (
          <div key={rel.version} className="trata-box-container">
            <div className="trata-box p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <span className="px-3 py-0.5 rounded-full bg-slate-950 text-white font-mono text-xs font-bold">
                  {rel.version}
                </span>
                <span className="font-mono text-xs text-slate-500">{rel.date}</span>
              </div>
              <h2 className="font-sans font-bold text-lg text-slate-950 mb-3">{rel.title}</h2>
              <ul className="space-y-2">
                {rel.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2.5 text-[13px] text-slate-700 leading-snug">
                    <Sparkles className="w-4 h-4 text-slate-900 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </PageShell>
  );
};

export const SolutionsPage: React.FC<SubPageProps> = ({ onBackHome, onNavigateView, focusId }) => {
  const validDomain = focusId && INDUSTRY_APPLICATIONS.some((s) => s.id === focusId) ? focusId : 'all';
  const [selectedDomain, setSelectedDomain] = useState<string>(validDomain);

  useEffect(() => {
    setSelectedDomain(focusId && INDUSTRY_APPLICATIONS.some((s) => s.id === focusId) ? focusId : 'all');
  }, [focusId]);

  const displayedSolutions =
    selectedDomain === 'all'
      ? INDUSTRY_APPLICATIONS
      : INDUSTRY_APPLICATIONS.filter((s) => s.id === selectedDomain);

  const solutionControls = (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => {
          setSelectedDomain('all');
          onNavigateView('solutions');
        }}
        className={`px-3.5 py-1.5 rounded-full font-mono text-xs cursor-pointer transition-all ${
          selectedDomain === 'all'
            ? 'bg-slate-950 text-white font-semibold'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
        }`}
      >
        All Domains ({INDUSTRY_APPLICATIONS.length})
      </button>
      {INDUSTRY_APPLICATIONS.map((sol) => (
        <button
          key={sol.id}
          type="button"
          onClick={() => {
            setSelectedDomain(sol.id);
            onNavigateView('solutions', sol.id);
          }}
          className={`px-3.5 py-1.5 rounded-full font-mono text-xs cursor-pointer transition-all ${
            selectedDomain === sol.id
              ? 'bg-slate-950 text-white font-semibold'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          {sol.label}
        </button>
      ))}
    </div>
  );

  return (
    <PageShell
      kicker="ENTERPRISE SOLUTIONS"
      title="Calibrated forecasting built for domain realities."
      subtitle="From zero-inflated spare-part SKUs and hierarchical supply chains to volatile power grids and capital markets."
      onBackHome={onBackHome}
      controls={solutionControls}
    >
      <div className={displayedSolutions.length === 1 ? 'w-full max-w-[590px] mx-auto' : 'grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-6'}>
        {displayedSolutions.map((sol) => (
          <div
            key={sol.id}
            className="trata-box-container h-full"
          >
            <div className="trata-box p-5 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-900">
                    {sol.label} · {sol.sub}
                  </span>
                  <span className="font-mono text-[10.5px] text-slate-400">#{sol.id}</span>
                </div>
                <h2 className="font-sans font-bold text-lg text-slate-950 mb-1.5">{sol.headline}</h2>
                <p className="text-[13px] text-slate-600 leading-snug mb-3.5">{sol.detail}</p>
              </div>
              <div>
                <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 font-mono text-[11px]">
                  {sol.metrics.map((m) => (
                    <div key={m.label}>
                      <div className="text-slate-400 truncate text-[10.5px]">{m.label}</div>
                      <div className="font-bold text-slate-950 mt-0.5 text-[11px]">{m.value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateView('signup')}
                    className="krama-shimmer-btn inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-950 text-white font-mono text-[10.5px] font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    <span>Test in Workspace</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateView('models')}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 font-mono text-[10.5px] hover:border-slate-300 transition-colors cursor-pointer"
                  >
                    <span>View Engine Stack</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className={`mt-10 flex flex-wrap gap-3 ${displayedSolutions.length === 1 ? 'justify-center' : ''}`}>
        <button
          type="button"
          onClick={() => onNavigateView('contact')}
          className="krama-shimmer-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
        >
          <span>Discuss Your Domain Workload</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
        {selectedDomain !== 'all' && (
          <button
            type="button"
            onClick={() => {
              setSelectedDomain('all');
              onNavigateView('solutions');
            }}
            className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-900 text-xs font-semibold cursor-pointer transition-colors"
          >
            Show All {INDUSTRY_APPLICATIONS.length} Domains
          </button>
        )}
      </div>
    </PageShell>
  );
};

export const CompanyPage: React.FC<SubPageProps> = ({ onBackHome, onNavigateView, focusId }) => (
  <PageShell
    kicker="ABOUT ANAGATAM & KRAMA"
    title="Institutional forecasting engineering, built cleanly in pure Python."
    subtitle="Created by Anagatam Technologies to eliminate fragile C++/Stan runtime bottlenecks while delivering calibrated uncertainty, neural flexibility, and compliance-grade auditability."
    onBackHome={onBackHome}
  >
    <div className="grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-6 mb-6">
      <div
        id="company-krama"
        className="trata-box-container h-full"
      >
        <div className="trata-box p-6 h-full">
          <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-900 mb-1.5">
            THE PLATFORM · KRAMA
          </div>
          <h2 className="font-sans font-bold text-lg text-slate-950 mb-1.5">About Krama</h2>
          <p className="text-[13px] text-slate-600 leading-snug">
            Krama combines structural regularized MAP state-space modeling, Skip-MLP AR-Net neural layers, Gradient Boosted trees, classical ETS/Theta, sparse intermittent engines, and exact MinT hierarchical reconciliation behind one lightweight NumPy/SciPy runtime.
          </p>
        </div>
      </div>

      <div
        id="company-anagatam"
        className="trata-box-container h-full"
      >
        <div className="trata-box p-6 h-full">
          <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 mb-1.5">
            THE ORGANIZATION · ANAGATAM TECHNOLOGIES
          </div>
          <h2 className="font-sans font-bold text-lg text-slate-950 mb-1.5">About Anagatam</h2>
          <p className="text-[13px] text-slate-600 leading-snug">
            Anagatam builds mathematically rigorous, operationally dependable open-core software from India for quantitative finance, retail planning, grid balancing, and automated logistics infrastructure.
          </p>
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 auto-rows-fr gap-6 mb-10">
      {[
        {
          icon: Layers,
          title: 'Design Philosophy',
          body: 'Modular decomposition first: every trend, harmonic, break, lag, and residual component stays inspectable and bounded rather than turning into an unexplainable black box.',
        },
        {
          icon: Activity,
          title: 'Empirical Calibration',
          body: 'Out-of-sample cross-validation, Diebold-Mariano significance tests, naive skill scoring, and distribution-free split conformal intervals ship as defaults.',
        },
        {
          icon: Building2,
          title: 'Open Core + Enterprise',
          body: 'Apache-2.0 open Python core on PyPI paired with multi-tenant FastAPI serving, air-gapped Docker deployments, and SHA-256 governance logs.',
        },
      ].map((card) => (
        <div key={card.title} className="trata-box-container h-full">
          <div className="trata-box p-6 h-full">
            <card.icon className="w-4 h-4 text-slate-900 mb-2" />
            <h2 className="font-sans font-bold text-base text-slate-950 mb-1.5">{card.title}</h2>
            <p className="text-[13px] text-slate-600 leading-snug">{card.body}</p>
          </div>
        </div>
      ))}
    </div>
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={() => onNavigateView('enterprise')}
        className="krama-shimmer-btn px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
      >
        Enterprise Deployment Options
      </button>
      <button
        type="button"
        onClick={() => onNavigateView('contact')}
        className="px-5 py-2.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-900 text-xs font-semibold cursor-pointer transition-colors"
      >
        Contact Engineering
      </button>
    </div>
  </PageShell>
);

export const EnterprisePage: React.FC<SubPageProps> = ({ onBackHome, onNavigateView }) => (
  <PageShell
    kicker="ENTERPRISE DEPLOYMENT"
    title="Run inside your VPC, Kubernetes cluster, or air-gapped enclave."
    subtitle="Self-contained FastAPI + NumPy/SciPy runtime with zero external LLM calls, pure-JSON artifact storage, and immutable audit logs."
    onBackHome={onBackHome}
  >
    <div className="grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-6">
      {[
        {
          icon: Server,
          title: 'Private VPC & Docker Enclaves',
          desc: 'Deploy the FastAPI /v1 container anywhere behind AWS PrivateLink, GCP VPC-SC, Azure Private Endpoints, or on-prem air-gapped hosts with zero outbound egress.',
        },
        {
          icon: ShieldCheck,
          title: 'Storage & Persistence',
          desc: 'Ships ready with SQLite WAL single-node persistence and scales cleanly to PostgreSQL with per-tenant scoped rows, datasets, and pure-JSON model serialization (zero pickle).',
        },
        {
          icon: Terminal,
          title: 'Automation & Quotas',
          desc: 'ThreadPool /v1/jobs async batch workers, sliding-window per-minute rate limiters, RBAC roles (admin/analyst/viewer), and GDPR /v1/tenant/purge erasure.',
        },
        {
          icon: FileText,
          title: 'MiFID II / Model Risk Governance',
          desc: 'Every fit, transform, changepoint, and scenario simulation records SHA-256 hash-chained audit logs for reproducible institutional sign-off.',
        },
      ].map((item) => (
        <div key={item.title} className="trata-box-container h-full">
          <div className="trata-box p-6 h-full">
            <item.icon className="w-4 h-4 text-slate-900 mb-2" />
            <h2 className="font-sans font-bold text-lg text-slate-950 mb-1.5">{item.title}</h2>
            <p className="text-[13px] text-slate-600 leading-snug">{item.desc}</p>
          </div>
        </div>
      ))}
    </div>
    <div className="mt-10">
      <button
        type="button"
        onClick={() => onNavigateView('contact')}
        className="krama-shimmer-btn px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
      >
        Request Architecture Review
      </button>
    </div>
  </PageShell>
);

export const ContactPage: React.FC<SubPageProps> = ({ onBackHome }) => {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [enquiryId, setEnquiryId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');

  const mailtoUrl = `mailto:team@anagatam.dev?subject=${encodeURIComponent(
    `Krama Enquiry from ${name || 'Website'}`
  )}&body=${encodeURIComponent(
    `Name: ${name}\nCompany: ${company || 'N/A'}\nReply-To: ${email}\n\n${message}`
  )}`;

  const copyBrief = () => {
    navigator.clipboard.writeText(`To: team@anagatam.dev\nFrom: ${name} <${email}>\nCompany: ${company || 'N/A'}\n\n${message}`);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 1600);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setServerError(null);
    const res = await safeFetchJson('/v1/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        company: company.trim() || undefined,
        message: message.trim(),
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setEnquiryId(res.data.enquiry_id);
      setSubmitted(true);
      return;
    }
    if (!res.unavailable) {
      setServerError(res.detail || 'Unable to submit enquiry.');
      return;
    }
    setEnquiryId(null);
    setSubmitted(true);
  };

  return (
    <PageShell
      kicker="CONTACT & ENQUIRIES"
      title="Talk directly with Krama engineers."
      subtitle="Reach out for enterprise VPC licenses, custom hierarchical/neural modeling pipelines, or SLA onboarding."
      onBackHome={onBackHome}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 auto-rows-fr gap-6">
        <div className="lg:col-span-2 trata-box-container h-full">
          <div className="trata-box p-6 h-full flex flex-col justify-center">
            {submitted ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
                <h2 className="font-sans font-bold text-xl text-slate-950 mb-2">
                  {enquiryId ? 'Enquiry Received' : 'Enquiry Prepared'}
                </h2>
                <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">
                  {enquiryId ? (
                    <>
                      Logged cleanly under reference <strong className="font-mono text-slate-950">{enquiryId}</strong>. Our engineering team will respond at{' '}
                      <span className="font-semibold text-slate-900">{email}</span>.
                    </>
                  ) : (
                    <>
                      Direct server ticket creation is offline right now — click below to send to{' '}
                      <a href={mailtoUrl} className="text-slate-950 font-semibold underline">
                        team@anagatam.dev
                      </a>{' '}
                      or copy your formatted brief.
                    </>
                  )}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <a
                    href={mailtoUrl}
                    className="krama-shimmer-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Open Email Draft</span>
                  </a>
                  <button
                    type="button"
                    onClick={copyBrief}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:border-slate-300 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    {copiedBrief ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedBrief ? 'Copied Brief' : 'Copy Brief'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-4 py-2 rounded-full bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    Edit Note
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="space-y-4"
              >
                {serverError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 font-mono text-xs text-rose-700">
                    {serverError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-mono text-[11px] text-slate-500 uppercase mb-1.5">Name</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ada Lovelace"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] text-slate-500 uppercase mb-1.5">Work Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ada@enterprise.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] text-slate-500 uppercase mb-1.5">Company</label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Analytical Engines"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-slate-950"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-slate-500 uppercase mb-1.5">Workload Details</label>
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share series scale, forecast horizon, or deployment requirements..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-slate-950"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="krama-shimmer-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Submitting...' : 'Submit Enquiry'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
        <div className="trata-box-container h-full">
          <div className="trata-box p-6 h-full space-y-4">
            <Mail className="w-5 h-5 text-slate-900" />
            <h2 className="font-sans font-bold text-lg text-slate-950">Direct Channels</h2>
            <div className="space-y-3 text-[13px] text-slate-600">
              <div>
                <div className="font-mono text-[11px] text-slate-400 uppercase">Email</div>
                <a href="mailto:team@anagatam.dev" className="font-medium text-slate-900 hover:text-slate-950 hover:underline">
                  team@anagatam.dev
                </a>
              </div>
              <div>
                <div className="font-mono text-[11px] text-slate-400 uppercase">Open Source Issues</div>
                <a href="https://github.com/Anagatam/Krama/issues" target="_blank" rel="noreferrer" className="font-medium text-slate-900 hover:text-slate-950 hover:underline">
                  github.com/Anagatam/Krama
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
};

export const LegalSecurityPage: React.FC<
  SubPageProps & { section: 'privacy' | 'terms' | 'security' }
> = ({ section, onBackHome, onNavigateView }) => {
  const docs = {
    privacy: {
      kicker: 'PRIVACY POLICY',
      title: 'Dataset isolation, zero cross-tenant training, and right to erasure.',
      subtitle: 'How Krama handles uploaded time-series records, API credentials, and tenant storage.',
      points: [
        { heading: 'Strict Tenant Data Isolation', body: 'All uploaded datasets, trained model JSONs, and forecast ledgers are strictly partitioned per tenant_id with zero cross-tenant pooling or external model telemetry.' },
        { heading: 'Credential Protection', body: 'Account passwords are hashed with PBKDF2-HMAC-SHA256 using random 16-byte salts. API keys are generated from cryptographic randomness and stored purely as SHA-256 digests.' },
        { heading: 'Right to Erasure (/v1/tenant/purge)', body: 'Tenant administrators can permanently purge datasets, model artifacts, jobs, and usage logs programmatically at any time.' },
      ],
    },
    terms: {
      kicker: 'TERMS OF SERVICE',
      title: 'Apache-2.0 open core and responsible statistical forecasting usage.',
      subtitle: 'Licensing, rate-limit compliance, and statistical decision-support disclaimers.',
      points: [
        { heading: 'Open-Source & SaaS Licensing', body: 'The core krama Python package is licensed under Apache-2.0. Hosted workspaces enforce monthly quota allocations and fair sliding-window per-minute throughput limits.' },
        { heading: 'Decision-Support Disclaimer', body: 'Forecasts, confidence intervals, and anomaly signals represent probabilistic estimates derived from historical data and do not constitute financial, trading, or legal advice.' },
        { heading: 'Human Oversight', body: 'Institutional deployments should apply risk controls, DriftMonitor checks, and governance review alongside automated forecast outputs.' },
      ],
    },
    security: {
      kicker: 'SECURITY ARCHITECTURE',
      title: 'Zero-pickle model storage and hash-chained compliance logs.',
      subtitle: 'Implemented cryptographic, deserialization, and access controls across krama.saas.',
      points: [
        { heading: 'Safe Pure-JSON Model Persistence', body: 'Krama never uses Python pickle or arbitrary code deserialization. Fitted structural, neural, and tree state is serialized as validated JSON payloads.' },
        { heading: 'Tamper-Evident SHA-256 Audit Chain', body: 'Every mutation links via entry_hash = SHA256(prev_hash || event_payload), verifiable end-to-end via GET /v1/audit/verify.' },
        { heading: 'RBAC & Short-Lived Bearer Tokens', body: 'Enforces admin, analyst, and viewer role scopes across every dataset, training, backtest, and audit endpoint.' },
      ],
    },
  } as const;

  const cur = docs[section];

  const legalControls = (
    <div className="flex flex-wrap gap-2">
      {(['privacy', 'terms', 'security'] as const).map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onNavigateView(tab)}
          className={`px-4 py-1.5 rounded-full font-mono text-xs capitalize cursor-pointer transition-all ${
            section === tab
              ? 'bg-slate-950 text-white font-semibold'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          {tab}
        </button>
      ))}
    </div>
  );

  return (
    <PageShell
      kicker={cur.kicker}
      title={cur.title}
      subtitle={cur.subtitle}
      onBackHome={onBackHome}
      controls={legalControls}
    >
      <div className="space-y-6">
        {cur.points.map((p) => (
          <div key={p.heading} className="trata-box-container">
            <div className="trata-box p-6">
              <div className="flex items-center gap-2 mb-1.5">
                <Lock className="w-4 h-4 text-slate-900" />
                <h2 className="font-sans font-bold text-base text-slate-950">{p.heading}</h2>
              </div>
              <p className="text-[13.5px] text-slate-600 leading-snug">{p.body}</p>
            </div>
          </div>
        ))}
      </div>
    </PageShell>
  );
};
