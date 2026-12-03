# Python SDK Quickstart

`KramaClient` defaults to `DEFAULT_BASE_URL = "https://krama.anagatam.workers.dev"` and uses Python's standard library (`urllib.request`) with zero extra HTTP dependencies.

## 1. Authenticate (`X-API-Key` or Account Signup)

```python
from krama import KramaClient

# Option A: Use an existing API key
client = KramaClient(api_key="krm_live_your_key")

# Option B: Provision a new tenant programmatically
bootstrap = KramaClient()
created = bootstrap.signup(
    name="Quantitative Research",
    email="quant@example.com",
    password="StrongPassword123!",
    plan="free",
)
# bootstrap.api_key is automatically populated
```

## 2. Single-Series Forecast

```python
import pandas as pd

df = pd.DataFrame({
    "ds": pd.date_range("2026-01-01", periods=30, freq="D"),
    "y": [100 + i * 1.4 for i in range(30)],
})

fc = client.forecast(
    df,
    periods=14,
    model_type="krama",      # or: theta, holt_winters, ridge_ar, neural_krama, boosted_krama, intermittent, auto
    robust=True,
    interval_width=0.90,
)
print(fc["forecast"][:3])
```

## 3. Multi-Series Global & Hierarchical Forecasts

```python
glob = client.global_forecast(
    series={"sku_a": df, "sku_b": df},
    periods=7,
)

hier = client.hierarchical_forecast(
    hierarchy={"Total": ["North", "South"]},
    bottom_series={"North": df, "South": df},
    periods=7,
    method="mint",
)
```

## 4. Anomaly Detection, Changepoints & Backtesting

```python
anomalies = client.detect_anomalies(df, z_threshold=3.5)
breaks = client.detect_changepoints(df, penalty=0.05)
cv = client.backtest(df, horizon=7, initial=14, period=7, strategy="expanding")
print(cv["metrics"])
```

## 5. Datasets, Saved Models & Key Management

```python
ds = client.upload_dataset("daily_sales.csv", df)
model = client.train_model("prod-krama-v1", df=df, config={"model_type": "krama", "robust": True})
pred = client.predict_model(model["model_id"], periods=14)

# Key management (requires 'admin' role)
new_key = client.create_api_key("ci-runner", role="analyst", expires_in_days=90)
rotated = client.rotate_api_key(new_key["key_id"], expires_in_days=90)
usage = client.get_usage()
audit = client.export_audit(limit=50)
```

## 6. Error Handling

Non-2xx responses raise `KramaApiError` with `.status_code`, `.detail`, and `.request_id`:

```python
from krama import KramaApiError

try:
    client.forecast(df, periods=30)
except KramaApiError as err:
    print(err.status_code, err.detail, err.request_id)
```
