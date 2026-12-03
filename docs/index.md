# Krama Forecasting SaaS SDK & Cloud API

Welcome to the official documentation for **`krama-forecast`** — the thin Python SDK, CLI, and REST API portal for Krama's managed time-series forecasting cloud at [`https://krama.anagatam.workers.dev`](https://krama.anagatam.workers.dev).

## Key Capabilities

- **8 Managed Forecasting Engines**: Select `krama` (structural state-space), `theta`, `holt_winters`, `ridge_ar`, `neural_krama`, `boosted_krama`, `intermittent` (Croston-SBA), or `auto` / `ensemble` via `model_type`.
- **Calibrated Conformal Uncertainty**: Native split-conformal prediction intervals (`yhat_lower`, `yhat_upper`) alongside trend and seasonal decomposition (`trend`, `seasonal`).
- **Anomaly & Structural Break Detection**: Robust MAD residual anomaly scanning (`/v1/detect/anomalies`) and PELT/BinSeg structural break segmentation (`/v1/detect/changepoints`).
- **Multi-Series & Hierarchical Rollups**: Global batch forecasting (`/v1/global/forecast`) and bottom-up/MinT hierarchical reconciliation (`/v1/hierarchical/forecast`).
- **Institutional Governance**: RBAC API keys (`viewer`, `analyst`, `admin`), atomic key rotation, `Idempotency-Key` deduplication, per-key quota attribution, and a SHA-256 hash-chained audit ledger.

## Install

```bash
pip install krama-forecast
```

## 30-Second Example

```python
import pandas as pd
from krama import KramaClient

df = pd.DataFrame({
    "ds": ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04"],
    "y": [102.4, 108.1, 115.6, 119.2],
})

with KramaClient(api_key="krm_live_your_key") as client:
    result = client.forecast(df, periods=14, model_type="krama", interval_width=0.9)
    print(pd.DataFrame(result["forecast"]).head())
```

## Useful Links

- **Live Portal & Edge API**: [https://krama.anagatam.workers.dev](https://krama.anagatam.workers.dev)
- **Interactive Swagger / OpenAPI**: [https://krama.anagatam.workers.dev/docs](https://krama.anagatam.workers.dev/docs)
- **GitHub Repository**: [https://github.com/Anagatam/Krama](https://github.com/Anagatam/Krama)
- **PyPI Package**: [https://pypi.org/project/krama-forecast/](https://pypi.org/project/krama-forecast/)
