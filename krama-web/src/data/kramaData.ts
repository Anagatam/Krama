export interface ObsPoint {
  ds: string;
  y: number;
}

export interface ForecastPoint {
  ds: string;
  yhat: number;
  yhat_lower: number;
  yhat_upper: number;
  trend?: number | null;
  seasonal?: number | null;
  holidays?: number | null;
}

export interface AuditEntry {
  seq: number;
  id: string;
  actor: string;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  prev_hash: string;
  entry_hash: string;
  created_at: string;
}

export interface AuthSession {
  tenantId: string;
  email: string;
  plan: 'free' | 'pro' | 'enterprise';
  apiKey?: string;
  bearerToken?: string;
  cookieAuth?: boolean;
  role: string;
  name?: string;
  isDemo?: boolean;
}

export type AppView =
  | 'home'
  | 'pricing'
  | 'docs'
  | 'api'
  | 'research'
  | 'models'
  | 'benchmarks'
  | 'releases'
  | 'solutions'
  | 'company'
  | 'contact'
  | 'enterprise'
  | 'privacy'
  | 'terms'
  | 'security'
  | 'signin'
  | 'signup'
  | 'app';

export type PresetKind = 'seasonal' | 'break' | 'spikes' | 'equity';

export function generatePresetCSV(kind: PresetKind, rows = 220): string {
  const lines = ['ds,y'];
  const start = new Date('2024-01-01T00:00:00Z');
  for (let i = 0; i < rows; i += 1) {
    const d = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10);
    let y = 100 + 0.24 * i + 7.2 * Math.sin((2 * Math.PI * i) / 7) + Math.sin(i * 1.3) * 1.5;
    if (kind === 'break' && i >= Math.floor(rows * 0.72)) {
      const k = i - Math.floor(rows * 0.72);
      y = 138.0 - 0.19 * k + 7.2 * Math.sin((2 * Math.PI * i) / 7) + Math.sin(i * 1.2) * 1.4;
    } else if (kind === 'spikes' && (i === 42 || i === 96 || i === 148 || i === 188)) {
      y += 64;
    } else if (kind === 'equity') {
      const regime = i < 140 ? 110 + 0.35 * i : 159 + 0.85 * (i - 140);
      y = regime + Math.sin(i * 0.45) * 4.2 + Math.cos(i * 1.7) * 1.9;
    }
    lines.push(`${d},${y.toFixed(2)}`);
  }
  return lines.join('\n');
}

export function parseCSV(text: string): ObsPoint[] {
  return text
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(',');
      return { ds: parts[0]?.trim() ?? '', y: Number.parseFloat(parts[1] ?? '') };
    })
    .filter((pt) => pt.ds && Number.isFinite(pt.y));
}

export const BENCHMARKS = [
  {
    name: 'Retail Store Demand (Holiday + Weekly)',
    suite: 'production' as const,
    engine: '4-Model Ensemble',
    kramaMae: '20.19',
    baselineMae: '125.31',
    speed: '461 ms (vs 491 ms)',
    delta: '6.2x lower MAE',
  },
  {
    name: 'Energy Grid Load Dispatch (Hourly MW)',
    suite: 'production' as const,
    engine: 'Fourier + Regressors',
    kramaMae: '25.31',
    baselineMae: '146.72',
    speed: '458 ms (vs 917 ms)',
    delta: '5.8x lower MAE',
  },
  {
    name: 'Warehouse Freight Volume',
    suite: 'production' as const,
    engine: '4-Model Ensemble',
    kramaMae: '35.45',
    baselineMae: '71.19',
    speed: '331 ms (vs 595 ms)',
    delta: '2.0x lower MAE',
  },
  {
    name: 'Cloud Compute FinOps Spend',
    suite: 'production' as const,
    engine: 'Robust + Ridge AR',
    kramaMae: '40.25',
    baselineMae: '72.97',
    speed: '140 ms (vs 569 ms)',
    delta: '4.1x faster fit',
  },
  {
    name: 'Quantitative Capital Flows',
    suite: 'production' as const,
    engine: '4-Model Ensemble',
    kramaMae: '28.40',
    baselineMae: '89.60',
    speed: '390 ms (vs 520 ms)',
    delta: '3.1x lower MAE',
  },
  {
    name: 'Late Piecewise Regime Break',
    suite: 'stress' as const,
    engine: 'Krama MAP (PELT)',
    kramaMae: '4.04',
    baselineMae: '7.36',
    speed: '93 ms (vs 363 ms)',
    delta: '3.9x faster · 1.8x better',
  },
  {
    name: '15 Extreme Training Spikes (+4σ)',
    suite: 'stress' as const,
    engine: 'Pseudo-Huber + MAD',
    kramaMae: '1.34',
    baselineMae: '1.82',
    speed: '79 ms (vs 142 ms)',
    delta: 'Winkler 6.0 vs 19.9',
  },
];

export const FORECASTING_MODELS = [
  {
    id: 'krama',
    name: 'Krama Structural MAP',
    badge: 'Flagship Engine',
    summary:
      'Regularized generalized additive decomposition optimizing piecewise linear/logistic trend, Fourier seasonality, holidays, and exogenous regressors via exact L-BFGS-B.',
    specs: ['Linear / Logistic / Flat Trend', 'Auto PELT & L1 Changepoints', 'Pseudo-Huber Robust Loss', 'Split Conformal Intervals'],
    snippet: `from krama import Krama\nm = Krama(changepoint_method="pelt", robust=True)\nm.fit(df).predict(horizon=45)`,
  },
  {
    id: 'ensemble',
    name: '4-Model Cross-Validated Ensemble',
    badge: 'Lowest OOS Error',
    summary:
      'Optimizes non-negative convex weights across Krama MAP, Theta, damped Holt-Winters, and Ridge AR(p) using expanding-window time-series validation.',
    specs: ['Expanding-Window CV Weights', 'Conformal Ensemble Residual Bands', 'Low Out-of-Sample Error', 'Automatic Model Diversity'],
    snippet: `from krama import EnsembleForecaster\nens = EnsembleForecaster()\nens.fit(df).predict(horizon=45)`,
  },
  {
    id: 'neural',
    name: 'NeuralKrama (Skip-MLP AR-Net)',
    badge: 'NeuralProphet AI',
    summary:
      'Pure-NumPy Skip-Connection AR-Net trained with AdamW + cosine LR over structural residuals, supporting lagged covariates, Pinball quantiles, direct multi-horizon outputs, and global cross-series training.',
    specs: ['Skip-MLP AR-Net & Lagged Covariates', 'Direct Multi-Horizon (n_forecasts)', 'Pinball Quantiles + Conformal', 'Glocal Multi-Series Transfer'],
    snippet: `from krama import NeuralKramaModel\nm = NeuralKramaModel(n_lags=7, n_forecasts=7)\nm.fit(df).predict(periods=30)`,
  },
  {
    id: 'auto_boosted',
    name: 'AutoKrama & BoostedKrama',
    badge: 'Adaptive AutoML',
    summary:
      'Automatically benchmarks structural, neural, HistGradientBoosting, ETS, Theta, RidgeAR, and sparse Croston/SBA/TSB intermittent models via holdout CV, plus MinT hierarchical reconciliation.',
    specs: ['Top-K Inverse-MSE AutoML Router', 'Detrended HistGBR Quantile Trees', 'Croston / SBA / TSB Sparse SKUs', 'Hierarchical MinT Reconciliation'],
    snippet: `from krama import AutoKrama\nm = AutoKrama(mode="ensemble", non_negative=True)\nm.fit(df).predict(periods=30)`,
  },
  {
    id: 'theta',
    name: 'Classic & Dynamic Theta',
    badge: 'M3/M4 Benchmark Winner',
    summary:
      'Decomposes seasonally adjusted observations into curvature-modulated Theta lines combining long-term linear drift with responsive short-term exponential smoothing.',
    specs: ['Deterministic Drift + SES', 'Fast Closed-Form Fit', 'Strong Monthly/Weekly Stability', 'Seasonal Deseasonalization'],
    snippet: `from krama.models import ThetaModel\nm = ThetaModel(seasonality_period=7)\nm.fit(df).predict(horizon=30)`,
  },
  {
    id: 'holt_winters',
    name: 'Damped Holt-Winters ETS',
    badge: 'Level · Trend · Season',
    summary:
      'State-space triple exponential smoothing with additive or multiplicative seasonal components and damped trend projection for operational demand.',
    specs: ['Level, Trend & Seasonal States', 'Damping Factor φ Control', 'Additive & Multiplicative Modes', 'Sub-20ms Execution'],
    snippet: `from krama.models import HoltWintersModel\nm = HoltWintersModel(seasonal="additive", seasonal_periods=7)\nm.fit(df).predict(horizon=30)`,
  },
  {
    id: 'ridge_ar',
    name: 'Ridge Autoregressive AR(p)',
    badge: 'Short-Horizon Momentum',
    summary:
      'L2-regularized multi-lag autoregressive regression capturing high-frequency serial correlation, regime momentum, and mean reversion.',
    specs: ['Auto / Custom Lag Order p', 'L2 Ridge Regularization', 'Fast Recursive Rollout', 'Direct Multi-Step Variance'],
    snippet: `from krama.models import RidgeAutoRegressiveModel\nm = RidgeAutoRegressiveModel(lags=14, alpha=1.0)\nm.fit(df).predict(horizon=30)`,
  },
  {
    id: 'kalman',
    name: 'Kalman State-Space (UCM)',
    badge: 'Structural Filter',
    summary:
      'Harvey unobserved components local linear trend + trigonometric seasonal Kalman filter with Huber innovation gating and hinge-guarded annual harmonic detection.',
    specs: ['Local Linear + Damped Trend', 'Huber Innovation Gating (±4σ)', 'Trigonometric Seasonal Harmonics', 'Split Conformal Bounds'],
    snippet: `from krama import KalmanStateSpaceModel\nm = KalmanStateSpaceModel(seasonal_periods=7, harmonics=2, robust=True)\nm.fit(df).predict(periods=30)`,
  },
  {
    id: 'foundation',
    name: 'Foundation Model Adapter',
    badge: 'Zero-Shot Bridge',
    summary:
      'Unified BaseForecaster wrapper supporting optional Chronos / TimesFM pretrained backends or custom zero-shot callables without bloating core runtime dependencies.',
    specs: ['Chronos & TimesFM Support', 'Custom Callable Adapter', 'Zero Core Dependency Bloat', 'Uniform Krama Predict Schema'],
    snippet: `from krama import FoundationModelAdapter\nm = FoundationModelAdapter(backend="auto", interval_width=0.80)\nm.fit(df).predict(periods=30)`,
  },
  {
    id: 'hierarchical',
    name: 'Hierarchical & Intermittent (MinT / SBA)',
    badge: 'Supply Chain & Sparse SKUs',
    summary:
      'Coherent multi-level hierarchy reconciliation (MinT trace minimization, OLS, Bottom-Up, Top-Down) paired with Croston, Syntetos-Boylan (SBA), and Teunter-Syntetos-Babai zero-inflated engines.',
    specs: ['MinT & OLS Coherent Totals', 'Croston / SBA / TSB Sparse Modes', 'Zero-Inflated Demand Calibrated', 'Aggregate -> SKU Disaggregation'],
    snippet: `from krama import HierarchicalForecaster, IntermittentDemandModel\nhf = HierarchicalForecaster(method="mint").fit(tree_df)\nhf.predict(horizon=14)`,
  },
];

export const INDUSTRY_APPLICATIONS = [
  {
    id: 'finance',
    label: 'Quantitative Finance',
    sub: 'Capital Flows, Liquidity & Cashflow',
    headline: 'Track momentum shifts and regime inflections across noisy financial curves.',
    detail:
      'Across noisy capital flow and liquidity curves, Krama 4-Model Ensemble eliminates overshoot after late trend changes and cuts holdout MAE cleanly vs Legacy L2 baselines.',
    metrics: [
      { label: 'Flow Holdout MAE', value: '28.40 (vs 89.60)' },
      { label: 'Post-Break Gain', value: '3.1x lower MAE' },
      { label: 'Solve Latency', value: '140 ms (4.1x faster)' },
    ],
  },
  {
    id: 'retail',
    label: 'Retail & E-Commerce',
    sub: 'Multi-Seasonal Store & Promo Demand',
    headline: 'Separate promotional spikes cleanly from baseline store demand.',
    detail:
      'Model weekly payroll cycles, annual gifting peaks, and regional holiday windows simultaneously—while Pseudo-Huber loss prevents one-day flash sales from distorting baseline inventory trend slopes.',
    metrics: [
      { label: 'Seasonal Harmonics', value: 'Weekly + Yearly + Custom' },
      { label: 'Promo Spike Immunity', value: 'Pseudo-Huber + MAD' },
      { label: 'Holiday Windows', value: 'Lower / Upper Day Shifts' },
    ],
  },
  {
    id: 'energy',
    label: 'Energy & Grid Load',
    sub: 'Multi-Horizon Megawatt & Renewable Dispatch',
    headline: 'Calibrated prediction bounds for volatile grid balancing.',
    detail:
      'Capture intraday and day-of-week load cycles alongside external weather regressors (Ridge/Lasso/ElasticNet) with distribution-free conformal intervals tailored for reserve margin planning.',
    metrics: [
      { label: 'Target Coverage', value: '90.0% Finite-Sample CI' },
      { label: 'Exogenous Regressors', value: 'Weather & Tariff Drivers' },
      { label: 'Sub-Hourly Support', value: 'Fourier + Daily Harmonics' },
    ],
  },
  {
    id: 'demand',
    label: 'Enterprise Demand Planning',
    sub: 'SKU-Level S&OP & Safety Stock',
    headline: 'Replace brittle spreadsheets with audited, repeatable SKU forecasts.',
    detail:
      'Run hundreds of SKU forecasts asynchronously via `/v1/jobs/forecast` with automatic logistic capacity caps, expanding-window backtests (`/v1/backtest`), and immutable SHA-256 audit trails.',
    metrics: [
      { label: 'Backtest Strategies', value: 'Expanding · Sliding · Walk' },
      { label: 'Capacity Growth', value: 'Logistic Cap & Floor' },
      { label: 'Multi-Tenant Scale', value: 'Up to 250k rows / call' },
    ],
  },
  {
    id: 'supply_chain',
    label: 'Supply Chain & Logistics',
    sub: 'Lead Times, Freight & Inventory Buffering',
    headline: 'Catch structural lead-time shifts weeks before stockouts hit.',
    detail:
      'PELT linear structural break detection spots permanent shifts in supplier lead times or lane congestion immediately, re-anchoring forecasts without waiting months for legacy rolling averages to catch up.',
    metrics: [
      { label: 'Break Detection', value: 'Exact PELT + BinSeg' },
      { label: 'Outlier Filtering', value: 'MAD Residual Scans' },
      { label: 'Async Pipelines', value: 'Background Job Queue' },
    ],
  },
  {
    id: 'operations',
    label: 'Cloud & FinOps Telemetry',
    sub: 'Compute Spend, Capacity & Anomaly Guardrails',
    headline: 'Forecast infrastructure growth and isolate cost anomalies automatically.',
    detail:
      'Embed Krama directly inside DevOps and FinOps platforms using scoped API keys (`/v1/api-keys`), monthly quota governance (`/v1/usage`), and robust anomaly scoring (`/v1/detect/anomalies`).',
    metrics: [
      { label: 'Auth & Security', value: 'JWT Bearer + SHA-256 Keys' },
      { label: 'Rate Governing', value: '60s Sliding Window' },
      { label: 'Audit Verification', value: 'Tamper-Evident Chain' },
    ],
  },
];

export const PRICING_PLANS = [
  {
    id: 'free' as const,
    name: 'Krama Open',
    price: '$0',
    inrPrice: '₹0',
    cadence: '/ month',
    badge: 'Apache-2.0 · Free',
    description: 'Full access to the open-source Python library and hosted Starter SaaS workspace.',
    limits: [
      '500 API forecasts / month',
      '60 requests / minute',
      'Up to 5,000 rows per series',
      'Up to 10 saved trained models',
      '4-Model Ensemble + Split Conformal included',
    ],
  },
  {
    id: 'pro' as const,
    name: 'Krama Pro',
    price: '$3',
    inrPrice: '₹250',
    cadence: '/ month',
    badge: 'Most Popular',
    description: 'Built for data science teams running continuous backtests, batch jobs, and API workflows.',
    limits: [
      '25,000 API forecasts / month',
      '300 requests / minute',
      'Up to 50,000 rows per series',
      'Up to 100 saved trained models',
      'Async jobs queue + Full SHA-256 Audit Ledger',
    ],
  },
];
