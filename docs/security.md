# Security & Governance

## Authentication & Sessions

- **Browser Sessions**: Issued via `HttpOnly; Secure; SameSite=Lax` `krama_session` cookies so API keys and HS256 JWT secrets are not stored in browser `localStorage` or `sessionStorage`.
- **Scoped API Keys**: Stored as SHA-256 digests (`key_hash`) in Cloudflare D1; plaintext `krm_live_...` secrets are shown once at mint/rotation time.
- **Role-Based Access Control**:
  - `viewer`: Read usage (`GET /v1/usage`), models, datasets, jobs, and audit logs.
  - `analyst`: Run forecasts, detections, backtests, dataset uploads, model training, prediction, and deletions.
  - `admin`: Mint, rotate, and revoke API keys; manage billing; purge tenant data (`DELETE /v1/tenant`).

## Cryptographic Audit Ledger

Mutating workspace operations append an entry to `audit_log` chained via `prev_hash -> entry_hash` (SHA-256). Query `GET /v1/audit` to inspect `chain_valid` and all historical actors/events.

## Transport & Payload Guards

- **TLS 1.3 Encryption (Free Cloudflare Edge + SDK Enforcement)**: `https://krama.anagatam.workers.dev` negotiates **TLS 1.3 (`TLS_AES_256_GCM_SHA384`)** by default, and `KramaClient` enforces `ssl.TLSVersion.TLSv1_3` (`enforce_tls_13=True`) on HTTPS connections to prevent protocol downgrade attacks.
- HSTS (`max-age=31536000; includeSubDomains`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, strict CSP, and allowlisted browser CORS.
- JSON payloads are capped at **2 MB** (`413` on oversized `Content-Length` or streamed bodies).
- Auth OTP verification & reset flows enforce per-IP rate limiting and OTP lockout protection.

## Reporting Vulnerabilities

Report suspected security vulnerabilities to **team@anagatam.dev** with reproduction steps rather than opening a public GitHub issue.
