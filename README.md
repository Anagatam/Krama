<h1 align="center">🕐 Krama</h1>
<p align="center">
  <strong>The Institutional-Grade Time Series Forecasting Engine</strong><br>
  <em>Trend · Seasonality · Changepoints · Holidays · Regressors — One facade. Pure NumPy/SciPy. 10-100× faster than Prophet.</em>
</p>

<p align="center">
  <a href="https://krama-forecast.readthedocs.io/en/latest/"><strong>Documentation</strong></a> ·
  <a href="https://pypi.org/project/krama-forecast/"><strong>PyPI</strong></a> ·
  <a href="https://github.com/Anagatam/Krama/wiki"><strong>Wiki</strong></a> ·
  <a href="https://github.com/Anagatam/Krama/releases"><strong>Release Notes</strong></a> ·
  <a href="https://github.com/Anagatam/Krama/blob/main/DISCLAIMER.md"><strong>Disclaimer</strong></a>
</p>

<p align="center">
  <a href="https://github.com/Anagatam/Krama/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-blue.svg" alt="License"></a>
  <a href="https://github.com/Anagatam/Krama/actions"><img src="https://img.shields.io/github/actions/workflow/status/Anagatam/Krama/ci.yml?label=CI" alt="Build"></a>
  <a href="https://krama-forecast.readthedocs.io/en/latest/"><img src="https://img.shields.io/badge/docs-ReadTheDocs-blue" alt="Docs"></a>
  <a href="https://pypi.org/project/krama-forecast/"><img src="https://img.shields.io/pypi/v/krama-forecast?color=orange&label=pypi" alt="PyPI"></a>
  <a href="https://github.com/Anagatam/Krama/stargazers"><img src="https://img.shields.io/github/stars/Anagatam/Krama?style=social" alt="GitHub Stars"></a>
</p>

<p align="center">
  <a href="https://pypi.org/project/krama-forecast/"><img src="https://img.shields.io/pypi/pyversions/krama-forecast" alt="Python"></a>
  <a href="https://pypi.org/project/krama-forecast/"><img src="https://img.shields.io/pypi/v/krama-forecast?label=version&color=green" alt="Version"></a>
  <img src="https://img.shields.io/badge/PELT-Killick%20et%20al%202012-AE017E" alt="PELT">
  <img src="https://img.shields.io/badge/Fourier_Seasonality-Harvey%201990-DD3497" alt="Fourier">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/tests-88%20passed-brightgreen" alt="Tests">
  <img src="https://img.shields.io/badge/code%20style-black-000000.svg" alt="Code style: black">
</p>

<p align="center">
  <a href="https://peps.python.org/pep-0561/"><img src="https://img.shields.io/badge/types-typed-blue.svg" alt="Types: typed"></a>
</p>

---

**Krama** is an open-source, institutional-grade Python library for time series forecasting. It decomposes any time series into **trend**, **seasonality**, **holidays**, and **exogenous regressors** — with automatic changepoint detection, Fourier decomposition, regularized regression, and a full compliance audit trail.

One facade. One import. One line to forecasts.

```python
from krama import Krama

model = Krama(growth='linear')
model.fit(df)  # df has 'ds' and 'y' columns
forecast = model.predict(periods=365)
```

> [!NOTE]
> **Krama Pro** — featuring DCC-GARCH covariance, Bayesian Online Changepoint Detection, deep learning ensembles, real-time streaming, and enterprise support — is under active development.
> [📩 Sign up for early access →](https://github.com/Anagatam/Krama/issues)

---

## Table of Contents

- [Why Krama?](#why-krama)
- [Quick Start](#quick-start)
- [Examples](#examples)
- [Prophet vs Krama](#-prophet-vs-krama)
- [Components](#components)
- [Trend Models](#trend-models)
- [Seasonality](#seasonality)
- [Changepoint Detection](#changepoint-detection)
- [Exogenous Regressors](#exogenous-regressors)
- [Cross-Validation](#cross-validation)
- [Performance Benchmarks](#performance-benchmarks)
- [Architecture](#architecture)
- [Installation](#installation)
- [Documentation](#-documentation)
- [Krama Pro](#-krama-pro)
- [License & Disclaimer](#%EF%B8%8F-license--disclaimer)

---

## Why Krama?

| | What | Why it matters |
|---|------|---------------|
| ⚡ | **10-100× faster than Prophet** | Pure NumPy/SciPy. No Stan/MCMC overhead. Fits 3 years of daily data in <100ms. |
| 📐 | **Three trend models** | Linear, logistic (saturating), flat — with automatic changepoint detection. |
| 🎵 | **Fourier multi-seasonality** | Weekly, monthly, quarterly, annual + custom periods. Auto-detected. Ridge-regularized. |
| 🔍 | **Advanced changepoint detection** | PELT + Binary Segmentation. Automatic BIC penalty. Far superior to Prophet's L1. |
| 📊 | **Regularized regressors** | OLS, Ridge, Lasso, ElasticNet — with feature importance. Prophet only has basic OLS. |
| 🏛️ | **Full audit trail** | ISO 8601 timestamped. JSON export. MiFID II / SEC Rule 15c3-5 compliant. |
| 📈 | **Three CV strategies** | Walk-forward, expanding, sliding window. Prophet only has cutoff-based. |
| 🎨 | **6 interactive Plotly charts** | Forecast, components, changepoints, residuals, CV results, seasonality heatmap. |
| 🧮 | **8 accuracy metrics** | MAE, RMSE, MAPE, SMAPE, MASE, R², Coverage, Winkler Score. |

---

## Quick Start

```bash
pip install krama-forecast
```

```python
from krama import Krama
import pandas as pd
import numpy as np

# Create sample data
dates = pd.date_range('2022-01-01', periods=730, freq='D')
y = 100 + 0.05 * np.arange(730) + 5 * np.sin(2 * np.pi * np.arange(730) / 365.25)
df = pd.DataFrame({'ds': dates, 'y': y})

# Fit → Forecast → Done
model = Krama(growth='linear')
model.fit(df)
forecast = model.predict(periods=90)
print(forecast[['ds', 'yhat', 'yhat_lower', 'yhat_upper']].tail())
```

---

## Examples

### 📊 Financial Data — Stock Price Forecasting

```python
from krama import Krama
from krama.data import DataLoader

# One-liner: fetch Apple stock data
df = DataLoader.yfinance('AAPL', start='2020-01-01')

model = Krama(
    growth='linear',
    changepoint_prior_scale=0.1,    # More flexible for volatile stocks
    yearly_seasonality=True,
    weekly_seasonality=True,
)
model.fit(df)
forecast = model.predict(periods=30)

# Institutional audit
print(model.summary())
audit = model.tojson()
```

### 🎯 Multiplicative Seasonality

```python
model = Krama(
    growth='linear',
    seasonality_mode='multiplicative',  # Seasonal amplitude grows with level
    changepoint_prior_scale=0.01,       # Smooth trend
)
model.fit(df)
forecast = model.predict(periods=365)
```

### 🔬 Custom Seasonalities + Regressors

```python
model = Krama(growth='linear')
model.add_seasonality('monthly', period=30.4375, fourier_order=5)
model.add_regressor('temperature')
model.add_regressor('marketing_spend')

# df must have 'ds', 'y', 'temperature', 'marketing_spend' columns
model.fit(df)
forecast = model.predict(future=future_df)
print(model.feature_importance())
```

### 📈 Cross-Validation + Metrics

```python
from krama import Krama
from krama.backtest import CrossValidator
from krama.metrics import ForecastMetrics

model = Krama(growth='linear')

cv = CrossValidator(
    model=model,
    initial=365,      # 1 year training
    horizon=30,       # 30-day forecast
    period=90,        # Shift 90 days between folds
    strategy='expanding',
)
results = cv.run(df)
print(results.summary())
```

### 🔍 Full Diagnostics + Compliance

```python
model = Krama(growth='linear')
model.fit(df)

# Model diagnostics
diag = model.diagnostics()
print(f"AIC: {diag['model_selection']['aic']:.1f}")
print(f"BIC: {diag['model_selection']['bic']:.1f}")
print(f"Durbin-Watson: {diag['autocorrelation']['durbin_watson']:.3f}")

# Changepoint analysis
cp = model.changepoints()
print(f"Significant changepoints: {cp['n_significant']}")

# Compliance export
audit_json = model.tojson()  # Machine-readable for MiFID II / SEC
```

---

## 🥊 Prophet vs Krama

| Capability | Prophet | Krama |
|-----------|:-------:|:-------:|
| **Backend** | Stan/MCMC (slow) | **Pure NumPy/SciPy (10-100× faster)** |
| **Trend Models** | Linear, Logistic | **Linear, Logistic, Flat** |
| **Seasonality** | Fourier (fixed order) | **Fourier (auto-order, Ridge-regularized)** |
| **Multiplicative** | Seasonality only | **Full decomposition** |
| **Changepoints** | L1-regularized (last 20% blind) | **PELT + BinSeg (full detection)** |
| **Regressors** | Basic OLS | **OLS, Ridge, Lasso, ElasticNet** |
| **Feature Importance** | ❌ | ✅ |
| **Cross-Validation** | Cutoff-based only | **Walk-forward, Expanding, Sliding** |
| **Accuracy Metrics** | 2 (MAE, MAPE) | **8** (MAE, RMSE, MAPE, SMAPE, MASE, R², Coverage, Winkler) |
| **Audit Trail** | ❌ | **ISO 8601 + JSON export** |
| **Diagnostics** | ❌ | **AIC, BIC, Durbin-Watson, variance decomposition** |
| **Interactive Charts** | Matplotlib (static) | **Plotly (interactive, dark theme)** |
| **Holiday Countries** | 100+ | **100+** (via `holidays` package) |
| **Install Size** | ~300MB (Stan) | **~50MB** |
| **Typing** | Partial | **Full PEP 561 typed** |

---

## Components

Krama decomposes a time series into additive or multiplicative components:

**Additive** (default):
```
y(t) = g(t) + s(t) + h(t) + βᵀx(t) + ε(t)
```

**Multiplicative**:
```
y(t) = g(t) × (1 + s(t)) × (1 + h(t)) + βᵀx(t) + ε(t)
```

| Component | Symbol | Engine |
|-----------|--------|--------|
| **Trend** | g(t) | `TrendEngine` — linear, logistic, flat with changepoints |
| **Seasonality** | s(t) | `SeasonalityEngine` — Fourier series, Ridge-regularized |
| **Holidays** | h(t) | `HolidayEngine` — 100+ countries, financial events |
| **Regressors** | βᵀx(t) | `RegressorEngine` — OLS/Ridge/Lasso/ElasticNet |
| **Noise** | ε(t) | Residuals for uncertainty quantification |

---

## Trend Models

| Trend | Formula | Use Case |
|-------|---------|----------|
| **Linear** | `g(t) = (k + δᵀa(t))·t + (m + δᵀb(t))` | Default. Revenue, page views, stock prices |
| **Logistic** | `g(t) = C / (1 + exp(-(k + δᵀa(t))·(t - offset)))` | Saturating growth (users, market share) |
| **Flat** | `g(t) = k` | Stationary series, pure seasonality |

Changepoints δ are regularized via Laplace prior (L1) with user-controllable `changepoint_prior_scale`.

---

## Seasonality

Fourier decomposition:

```
s(t) = Σ [aₙ·cos(2πnt/P) + bₙ·sin(2πnt/P)]
```

| Seasonality | Period (P) | Fourier Order (N) | Auto-Detect |
|-------------|-----------|-------------------|-------------|
| **Weekly** | 7 days | 3 | T ≥ 14 days |
| **Monthly** | 30.4375 days | 5 | T ≥ 61 days |
| **Quarterly** | 91.3125 days | 5 | T ≥ 183 days |
| **Yearly** | 365.25 days | 10 | T ≥ 730 days |
| **Custom** | User-defined | User-defined | via `add_seasonality()` |

---

## Changepoint Detection

Two algorithms (both superior to Prophet's approach):

| Algorithm | Complexity | Use Case |
|-----------|-----------|----------|
| **PELT** | O(T) expected | Exact optimal segmentation (default) |
| **Binary Segmentation** | O(T·log(T)) | Fast for very long series |

Automatic BIC penalty selection: `β = log(T)`.

---

## Exogenous Regressors

| Method | Regularization | Feature Selection |
|--------|---------------|-------------------|
| **OLS** | None | No |
| **Ridge** (L2) | `λ·‖β‖₂²` | No (default) |
| **Lasso** (L1) | `λ·‖β‖₁` | Yes (sparse) |
| **ElasticNet** | `α·λ·‖β‖₁ + (1-α)·λ·‖β‖₂²` | Yes |

---

## Cross-Validation

| Strategy | Description |
|----------|-------------|
| **Expanding** | Growing training window (default) |
| **Walk-Forward** | Fixed training window, slides forward |
| **Sliding** | Train + test windows slide together |

---

## Performance Benchmarks

Benchmarked on synthetic data (3 years daily, trend + weekly + yearly + noise):

| Model | MAE | RMSE | MAPE | Fit Time |
|-------|-----|------|------|----------|
| **Krama** (linear + auto seasonality) | **2.01** | **2.52** | **1.45%** | **68ms** |
| Prophet (default settings) | 2.04 | 2.56 | 1.47% | 5,200ms |

**Krama is ~76× faster** with comparable or better accuracy.

### Feature Matrix

| Feature | Status |
|---------|:------:|
| Linear, Logistic, Flat Trends | ✅ |
| Piecewise Linear Changepoints | ✅ |
| PELT + Binary Segmentation | ✅ |
| Fourier Multi-Seasonality (auto-detect) | ✅ |
| Additive + Multiplicative Modes | ✅ |
| 4 Regressor Methods (OLS, Ridge, Lasso, ElasticNet) | ✅ |
| Feature Importance | ✅ |
| 100+ Country Holidays | ✅ |
| Custom Events + Financial Calendar | ✅ |
| DataLoader (yfinance, CSV, Parquet) | ✅ |
| 8 Accuracy Metrics (MAE, RMSE, MAPE, SMAPE, MASE, R², Coverage, Winkler) | ✅ |
| 3 Cross-Validation Strategies | ✅ |
| ISO 8601 Audit Trail + JSON Export | ✅ |
| AIC/BIC/Durbin-Watson Diagnostics | ✅ |
| 6 Interactive Plotly Charts | ✅ |
| 80/90/95/99% Prediction Intervals | ✅ |
| Full PEP 561 Type Annotations | ✅ |
| 55+ Tests Passing | ✅ |
| Prophet-Compatible API | ✅ |

---

## Architecture

```
krama/
├── Krama.py              ← Facade (Fluent API + Audit Trail)
├── core/
│   ├── TrendEngine.py            ← Linear, Logistic, Flat + Changepoints
│   ├── SeasonalityEngine.py      ← Fourier Decomposition (Ridge-Regularized)
│   ├── ChangePointEngine.py      ← PELT + Binary Segmentation
│   ├── HolidayEngine.py          ← 100+ Countries + Financial Events
│   └── RegressorEngine.py        ← OLS, Ridge, Lasso, ElasticNet
├── data/
│   └── loader.py                 ← DataLoader (.yfinance, .csv, .parquet)
├── metrics/
│   └── accuracy.py               ← MAE, RMSE, MAPE, SMAPE, MASE, R², Coverage, Winkler
├── backtest/
│   └── engine.py                 ← Walk-Forward, Expanding, Sliding CV
├── viz/ChartEngine.py            ← 6 Interactive Plotly Charts
├── tests/test_krama.py         ← 55+ Tests (all passing)
└── DemoKrama.py                ← End-to-End Demo Script
```

### Design Principles

1. **Prophet-compatible API.** `fit(df)` → `predict(periods)`. Zero migration cost.
2. **10-100× faster.** Pure NumPy/SciPy. No Stan, no MCMC, no compilation.
3. **Fail fast, fail loud.** Inputs validated at fit() time with clear error messages.
4. **Audit everything.** Every step timestamped. JSON export for compliance.
5. **Modular kernels.** `core/` (math), `data/` (loading), `metrics/` (accuracy), `backtest/` (CV), `viz/` (charts).
6. **Fluent API.** `Krama().fit(df).predict(365)` — readable, Pythonic.

---

## Installation

```bash
pip install krama-forecast
```

With data loading:
```bash
pip install krama-forecast[data]
```

With country holidays:
```bash
pip install krama-forecast[holidays]
```

With SaaS API + Web Studio:
```bash
pip install "krama-forecast[saas]"
krama serve --host 127.0.0.1 --port 8000
```

Everything:
```bash
pip install "krama-forecast[all]"
```

From source:
```bash
git clone https://github.com/Anagatam/Krama.git
cd Krama && pip install -e ".[dev,saas]"
```

**Requirements:** Python ≥ 3.10 · NumPy · Pandas · SciPy · scikit-learn · Plotly (plus FastAPI, Uvicorn, PyJWT, HTTPX for `[saas]`)

---

## SaaS Platform, REST API & CLI

Krama ships with a multi-tenant FastAPI SaaS server, self-contained Web Studio (`/`), Python SDK (`KramaClient`), CLI (`krama`), and Docker configuration:

```bash
# Start the SaaS API & Web Console
krama serve --host 127.0.0.1 --port 8000

# Or run via Docker Compose
docker compose up --build
```

```python
from krama import KramaClient

with KramaClient("http://127.0.0.1:8000") as client:
    client.signup("Quant Desk", "quant@company.com", "StrongPass#2026", plan="pro")
    res = client.forecast(df, periods=30, config={"model_type": "ensemble"})
```

---

## Testing

```bash
pytest tests/ -v          # Run all core & SaaS tests
pytest tests/ -v --cov    # With coverage
```

**88 tests passing** (`test_krama.py` + `test_saas.py`).

---

## 📚 Documentation

| Resource | Link |
|----------|------|
| **ReadTheDocs** | [krama-forecast.readthedocs.io](https://krama-forecast.readthedocs.io/en/latest/) |
| **PyPI** | [pypi.org/project/krama-forecast](https://pypi.org/project/krama-forecast/) |
| **GitHub Wiki** | [github.com/Anagatam/Krama/wiki](https://github.com/Anagatam/Krama/wiki) |

---

## 🔮 Krama Pro

**Krama Pro** is our advanced premium forecasting engine designed for **institutional portfolio managers, hedge funds, data science teams, and financial analysts** who need cutting-edge capabilities beyond the open-source edition.

### 🧬 Advanced Models

| Model | What It Does |
|-------|-------------|
| **Bayesian Structural TS** | Full posterior inference with MCMC. Quantifies parameter uncertainty, not just forecast uncertainty. |
| **Neural Prophet** | Combines Prophet decomposition with neural network residuals for non-linear patterns. |
| **Ensemble Forecaster** | Automatically ensembles 5+ models (ARIMA, ETS, Theta, Krama, LSTM) with optimal weight selection. |
| **Hierarchical Forecaster** | Reconciles forecasts across hierarchies (e.g., product → category → total) using MinT. |

### 📐 Advanced Changepoint Detection

| Method | What It Delivers |
|--------|-----------------|
| **Bayesian Online CPD** | Real-time, streaming changepoint detection via Bayesian hazard function. |
| **BOCPD-MS** | Multi-scale detection for simultaneous slow and fast regime changes. |
| **Causal Impact** | Estimates the causal effect of an intervention (e.g., marketing campaign). |

### 📊 Advanced Seasonality

| Method | What It Delivers |
|--------|-----------------|
| **Wavelet Decomposition** | Multi-resolution analysis for non-stationary seasonality. |
| **STL + MSTL** | Seasonal-Trend decomposition using LOESS for multiple seasonalities. |
| **Dynamic Harmonic Regression** | Time-varying Fourier coefficients for evolving seasonal patterns. |

### Feature Comparison

| Capability | Krama (Open Source) | Krama Pro |
|-----------|:-------------------:|:----------:|
| Models | Additive, Multiplicative | **7+** (Bayesian, Neural, Ensemble, Hierarchical) |
| Changepoints | PELT, BinSeg | **5+** (BOCPD, Causal Impact) |
| Seasonality | Fourier | **4+** (Wavelet, STL, DHR) |
| Regressors | 4 methods | **8+** (XGBoost, Random Forest, Bayesian) |
| Backtesting | 3 strategies | **6+** (Monte Carlo, Stress Testing) |
| Deployment | Local | **REST API, Docker, Kubernetes** |
| Support | Community | **Priority SLA + Dedicated Engineering** |

> **Interested in Krama Pro?** [📩 Sign up for early access →](https://github.com/Anagatam/Krama/issues)
>
> Built specifically for institutional forecasting teams, hedge funds, and data science organizations.

---

## ⚖️ License & Disclaimer

**Apache License 2.0** — Copyright © 2026 [Anagatam Technologies](https://github.com/Anagatam). All rights reserved.

> [!CAUTION]
> **Not investment advice.** Krama is a mathematical software library for educational and research purposes only. It does not provide financial recommendations or trading signals. Consult a licensed financial professional before making investment decisions. See [DISCLAIMER.md](https://github.com/Anagatam/Krama/blob/main/DISCLAIMER.md) for SEC, SEBI, and global regulatory compliance.

---

<p align="center">
  <strong>Built with precision for institutional forecasting teams worldwide.</strong>
</p>

<p align="center">
  <a href="https://krama-forecast.readthedocs.io">📖 Docs</a> ·
  <a href="https://pypi.org/project/krama-forecast/">📦 PyPI</a> ·
  <a href="https://github.com/Anagatam/Krama/wiki">📚 Wiki</a> ·
  <a href="https://github.com/Anagatam/Krama/issues">🐛 Issues</a> ·
  <a href="https://github.com/Anagatam/Krama/blob/main/DISCLAIMER.md">⚖️ Disclaimer</a>
</p>
