# REST API Reference

Base URL: `https://krama.anagatam.workers.dev`  
Interactive Swagger UI: `https://krama.anagatam.workers.dev/docs` · Schema: `/openapi.json`

## Authentication & Headers

- **`X-API-Key: krm_live_...`** — Preferred for server-to-server, CI, Python SDK, and CLI traffic.
- **`Authorization: Bearer <jwt>`** or `HttpOnly` `krama_session` cookie — Used for session login via `/v1/auth/token`.
- **`Idempotency-Key: <unique-id>`** *(optional, max 128 chars)* — Deduplicates retries for 24 hours on `/v1/forecast`, `/v1/global/forecast`, `/v1/hierarchical/forecast`, `/v1/models/train`, and `/v1/jobs/forecast`, returning `X-Idempotent-Replay: true` without double-charging quota.

## Core Endpoints

| Method | Path | Min Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Edge health probe |
| `GET` | `/ready` | Public | Cloudflare D1 connectivity check |
| `POST` | `/v1/tenants` | Public | Provision organization tenant & initial admin API key |
| `POST` | `/v1/auth/token` | Public | Exchange email & password for HS256 JWT + `HttpOnly` cookie |
| `GET` | `/v1/auth/me` | `viewer` | Active profile, verification & billing status |
| `POST` | `/v1/forecast` | `analyst` | Single-series forecast across 8 engines with conformal intervals |
| `POST` | `/v1/global/forecast` | `analyst` | Multi-series batch forecasting |
| `POST` | `/v1/hierarchical/forecast` | `analyst` | Bottom-up / MinT hierarchical reconciliation |
| `POST` | `/v1/detect/anomalies` | `analyst` | MAD-normalized robust residual outlier scan |
| `POST` | `/v1/detect/changepoints` | `analyst` | PELT / BinSeg structural break segmentation |
| `POST` | `/v1/backtest` | `analyst` | Expanding or rolling cross-validation (`MAE`, `RMSE`, `MAPE`, `coverage`) |
| `GET` / `POST` | `/v1/datasets` | `viewer` / `analyst` | List or persist JSON datasets (`sha256` verified) |
| `GET` / `DELETE` | `/v1/datasets/{id}` | `viewer` / `analyst` | Retrieve records or delete dataset |
| `GET` | `/v1/models` | `viewer` | List saved models |
| `POST` | `/v1/models/train` | `analyst` | Train & persist model metadata in Cloudflare D1 |
| `POST` | `/v1/models/{id}/predict` | `analyst` | Forecast from a saved model |
| `DELETE` | `/v1/models/{id}` | `analyst` | Delete a persisted model |
| `POST` / `GET` | `/v1/jobs/forecast` / `/v1/jobs/{id}` | `analyst` / `viewer` | Queue or inspect a forecast job |
| `GET` / `POST` | `/v1/api-keys` | `admin` | List or mint scoped API keys (`viewer`, `analyst`, `admin`) |
| `POST` | `/v1/api-keys/{id}/rotate` | `admin` | Atomically issue replacement key & revoke previous secret |
| `DELETE` | `/v1/api-keys/{id}` | `admin` | Revoke API key |
| `GET` | `/v1/usage` | `viewer` | Monthly forecast units, limits, saved model count, & `per_key_usage` |
| `GET` | `/v1/audit` | `viewer` | Tamper-evident SHA-256 audit ledger + chain verification |
| `DELETE` | `/v1/tenant` | `admin` | Permanent GDPR tenant purge |

## Rate Limits & Plan Quotas

| Plan | Monthly Forecasts | Rate Limit | Max Rows / Series | Max Saved Models |
| :--- | :--- | :--- | :--- | :--- |
| **Free** | `500` | `60 req/min` | `5,000` | `10` |
| **Pro** | `25,000` | `300 req/min` | `50,000` | `100` |
| **Enterprise** | `1,000,000` | `2,000 req/min` | `250,000` | `1,000` |

Every authenticated response returns `X-RateLimit-Limit` and `X-RateLimit-Remaining` headers (plus `Retry-After` on `429`).
