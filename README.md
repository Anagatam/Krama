<h1 align="center">Krama</h1>
<p align="center">
  <strong>Institutional Time-Series Forecasting SaaS Platform, Python SDK &amp; CLI</strong><br>
  <em>Regularized structural decomposition, 8 forecasting engines, split-conformal intervals, and SHA-256 audit trails.</em>
</p>

<p align="center">
  <a href="https://krama.anagatam.workers.dev"><strong>Cloud Portal</strong></a> ·
  <a href="https://krama-forecast.readthedocs.io/en/latest/"><strong>Documentation</strong></a> ·
  <a href="https://krama.anagatam.workers.dev/docs"><strong>Swagger / OpenAPI</strong></a> ·
  <a href="https://pypi.org/project/krama-forecast/"><strong>PyPI</strong></a> ·
  <a href="https://github.com/Anagatam/Krama/blob/main/DISCLAIMER.md"><strong>Disclaimer</strong></a>
</p>

<p align="center">
  <a href="https://github.com/Anagatam/Krama/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-blue.svg" alt="License"></a>
  <a href="https://github.com/Anagatam/Krama/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Anagatam/Krama/ci.yml?branch=main&label=CI" alt="CI Status"></a>
  <a href="https://codecov.io/gh/Anagatam/Krama"><img src="https://codecov.io/gh/Anagatam/Krama/graph/badge.svg" alt="Codecov"></a>
  <a href="https://krama-forecast.readthedocs.io/en/latest/"><img src="https://readthedocs.org/projects/krama-forecast/badge/?version=latest" alt="ReadTheDocs"></a>
  <a href="https://pypi.org/project/krama-forecast/"><img src="https://img.shields.io/pypi/v/krama-forecast?color=orange&label=pypi" alt="PyPI"></a>
  <a href="https://pypi.org/project/krama-forecast/"><img src="https://img.shields.io/pypi/pyversions/krama-forecast" alt="Python"></a>
  <a href="https://peps.python.org/pep-0561/"><img src="https://img.shields.io/badge/types-PEP%20561-blue.svg" alt="PEP 561 Typed"></a>
</p>

---

**Krama** provides a hosted multi-tenant forecasting engine on Cloudflare Workers + D1 alongside a zero-dependency-overhead Python client SDK (`KramaClient`), CLI (`krama`), and interactive Developer API Portal.

## Quick Start

### 1. Install the Python SDK & CLI

```bash
pip install krama-forecast
```

### 2. Forecast with Python

```python
import pandas as pd
from krama import KramaClient

df = pd.DataFrame({
    "ds": ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04"],
    "y": [102.4, 108.1, 115.6, 119.2],
})

with KramaClient(api_key="krm_live_your_key") as client:
    res = client.forecast(df, periods=14, model_type="krama", robust=True, interval_width=0.90)
    print(pd.DataFrame(res["forecast"]).head())
```

### 3. Forecast from the CLI

```bash
export KRAMA_API_KEY="krm_live_your_key"
krama forecast sales.csv --periods 14 --model-type krama --robust --output forecast.csv
```

---

## Core Capabilities

| Capability | Endpoint | SDK Method |
| :--- | :--- | :--- |
| **Single-Series Conformal Forecast** | `POST /v1/forecast` | `client.forecast(...)` |
| **Multi-Series Batch Forecast** | `POST /v1/global/forecast` | `client.global_forecast(...)` |
| **MinT Hierarchical Reconciliation** | `POST /v1/hierarchical/forecast` | `client.hierarchical_forecast(...)` |
| **MAD Residual Anomaly Scan** | `POST /v1/detect/anomalies` | `client.detect_anomalies(...)` |
| **PELT / BinSeg Structural Breaks** | `POST /v1/detect/changepoints` | `client.detect_changepoints(...)` |
| **Rolling & Expanding Cross-Validation** | `POST /v1/backtest` | `client.backtest(...)` |
| **Datasets & Saved Models** | `POST /v1/datasets`, `POST /v1/models/train` | `client.upload_dataset(...)`, `client.train_model(...)` |
| **Scoped API Keys & Rotation** | `POST /v1/api-keys`, `/rotate` | `client.create_api_key(...)`, `client.rotate_api_key(...)` |
| **Usage, Per-Key Stats & Audit Ledger** | `GET /v1/usage`, `GET /v1/audit` | `client.get_usage()`, `client.export_audit()` |

---

## Repository Structure

```text
├── krama/                  # Official thin Python SDK (KramaClient) & CLI (krama)
├── tests/                  # SDK & CLI pytest suite
├── krama-web/              # React + TypeScript Developer Portal & Documentation SPA
├── docs/                   # ReadTheDocs (Material for MkDocs) documentation pages
├── .readthedocs.yaml       # ReadTheDocs v2 build configuration
├── mkdocs.yml              # MkDocs configuration
├── codecov.yml             # Codecov coverage thresholds & path filters
└── .github/                # CI/CD workflows, issue & PR templates
```

---

## Documentation & Links

- **Cloud Portal & Playground**: [https://krama.anagatam.workers.dev](https://krama.anagatam.workers.dev)
- **ReadTheDocs**: [https://krama-forecast.readthedocs.io/en/latest/](https://krama-forecast.readthedocs.io/en/latest/)
- **Interactive OpenAPI / Swagger**: [https://krama.anagatam.workers.dev/docs](https://krama.anagatam.workers.dev/docs)
- **Contributing**: [CONTRIBUTING.md](CONTRIBUTING.md) · **Security**: [SECURITY.md](SECURITY.md) · **Changelog**: [CHANGELOG.md](CHANGELOG.md) · **Code of Conduct**: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)

---

## License & Disclaimer

**Apache License 2.0** — Copyright © 2026 [Anagatam Technologies](https://github.com/Anagatam). All rights reserved.

> [!CAUTION]
> **Not investment advice.** Krama is a mathematical forecasting platform for engineering, research, and planning use only. See [DISCLAIMER.md](DISCLAIMER.md) for regulatory compliance details.
