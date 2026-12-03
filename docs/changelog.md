# Changelog

## v1.0.0 — Managed Edge SaaS & Thin Python SDK

- Packaged thin zero-HTTP-dependency Python SDK (`KramaClient`, `KramaApiError`, `DEFAULT_BASE_URL`) and `krama` CLI targeting `https://krama.anagatam.workers.dev`.
- Added single-series, global batch, MinT hierarchical, MAD anomaly detection, PELT/BinSeg changepoint, backtesting, dataset CRUD, model train/predict/delete, and async job endpoints.
- Added atomic key rotation (`/v1/api-keys/{id}/rotate`), key expiration, `Idempotency-Key` deduplication, `per_key_usage`, `HttpOnly` cookie portal auth, Stripe billing hooks, and SHA-256 audit ledger verification.
