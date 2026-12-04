"""
Krama SaaS — Official Python Client SDK
Works with both the hosted Cloudflare Edge API (https://krama.anagatam.workers.dev)
and self-hosted FastAPI deployments without requiring extra HTTP dependencies.
"""

from __future__ import annotations

import json
import ssl
import urllib.error
import urllib.request
from typing import Any, Optional

import pandas as pd

DEFAULT_BASE_URL = "https://krama.anagatam.workers.dev"


class KramaApiError(RuntimeError):
    """Raised when the Krama API returns a non-2xx HTTP status."""

    def __init__(self, status_code: int, detail: str, request_id: Optional[str] = None):
        self.status_code = status_code
        self.detail = detail
        self.request_id = request_id
        super().__init__(f"HTTP {status_code}: {detail}")


class KramaClient:
    """Typed HTTP client for interacting with the Krama Forecasting SaaS API."""

    def __init__(
        self,
        base_url: str = DEFAULT_BASE_URL,
        api_key: Optional[str] = None,
        bearer_token: Optional[str] = None,
        timeout: float = 30.0,
        enforce_tls_13: bool = True,
        _http_client: Any = None,
    ):
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.bearer_token = bearer_token
        self.timeout = timeout
        self.enforce_tls_13 = enforce_tls_13
        self._client = _http_client

    def _ssl_context(self) -> Optional[ssl.SSLContext]:
        if not self.enforce_tls_13:
            return None
        ctx = ssl.create_default_context()
        ctx.minimum_version = ssl.TLSVersion.TLSv1_3
        return ctx

    def close(self) -> None:
        if self._client is not None and hasattr(self._client, "close"):
            self._client.close()

    def __enter__(self) -> "KramaClient":
        return self

    def __exit__(self, *_args: Any) -> None:
        self.close()

    def _headers(self) -> dict[str, str]:
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "krama-python-sdk/1.0",
        }
        if self.api_key:
            headers["X-API-Key"] = self.api_key
        elif self.bearer_token:
            headers["Authorization"] = f"Bearer {self.bearer_token}"
        return headers

    def _request(
        self,
        method: str,
        path: str,
        payload: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        headers = self._headers()
        if self._client is not None:
            resp = self._client.request(method, path, headers=headers, json=payload)
            if resp.status_code >= 400:
                body = resp.json() if resp.content else {}
                raise KramaApiError(
                    resp.status_code,
                    str(body.get("detail") or resp.text),
                    body.get("request_id"),
                )
            return resp.json()

        url = f"{self.base_url}{path}"
        data_bytes = json.dumps(payload).encode("utf-8") if payload is not None else None
        req = urllib.request.Request(url, data=data_bytes, headers=headers, method=method)
        ssl_ctx = self._ssl_context() if url.startswith("https://") else None
        try:
            with urllib.request.urlopen(req, timeout=self.timeout, context=ssl_ctx) as resp:
                raw = resp.read().decode("utf-8")
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as exc:
            raw = exc.read().decode("utf-8", errors="replace")
            try:
                parsed = json.loads(raw)
                detail = str(parsed.get("detail") or raw)
                req_id = parsed.get("request_id")
            except Exception:
                detail = raw
                req_id = None
            raise KramaApiError(exc.code, detail, req_id) from exc

    @staticmethod
    def _df_to_records(df_or_records: pd.DataFrame | list[dict[str, Any]]) -> list[dict[str, Any]]:
        if isinstance(df_or_records, list):
            return df_or_records
        out = df_or_records.copy()
        if "ds" in out.columns:
            out["ds"] = pd.to_datetime(out["ds"]).dt.strftime("%Y-%m-%dT%H:%M:%S")
        return out.to_dict(orient="records")

    def signup(
        self, name: str, email: str, password: str, plan: str = "free", full_name: Optional[str] = None
    ) -> dict[str, Any]:
        body: dict[str, Any] = {"name": name, "email": email, "password": password, "plan": plan}
        if full_name:
            body["full_name"] = full_name
        data = self._request("POST", "/v1/tenants", body)
        self.api_key = data["api_key"]
        return data

    def login(self, email: str, password: str) -> dict[str, Any]:
        data = self._request("POST", "/v1/auth/token", {"email": email, "password": password})
        self.bearer_token = data["access_token"]
        return data

    def me(self) -> dict[str, Any]:
        return self._request("GET", "/v1/auth/me")

    def change_password(self, current_password: str, new_password: str) -> dict[str, Any]:
        return self._request(
            "POST",
            "/v1/auth/change-password",
            {"current_password": current_password, "new_password": new_password},
        )

    def upload_dataset(self, name: str, df: pd.DataFrame) -> dict[str, Any]:
        return self._request("POST", "/v1/datasets", {"name": name, "data": self._df_to_records(df)})

    def forecast(
        self,
        df: Optional[pd.DataFrame | list[dict[str, Any]]] = None,
        dataset_id: Optional[str] = None,
        periods: int = 30,
        config: Optional[dict[str, Any]] = None,
        include_history: bool = False,
        *,
        data: Optional[list[dict[str, Any]] | pd.DataFrame] = None,
        model_type: Optional[str] = None,
        robust: Optional[bool] = None,
        interval_width: Optional[float] = None,
    ) -> dict[str, Any]:
        merged_cfg: dict[str, Any] = dict(config or {})
        if model_type is not None:
            merged_cfg.setdefault("model_type", model_type)
        if robust is not None:
            merged_cfg.setdefault("robust", robust)
        if interval_width is not None:
            merged_cfg.setdefault("interval_width", interval_width)
        payload: dict[str, Any] = {
            "periods": periods,
            "include_history": include_history,
            "config": merged_cfg,
        }
        source = data if data is not None else df
        if dataset_id is not None:
            payload["dataset_id"] = dataset_id
        elif source is not None:
            payload["data"] = self._df_to_records(source)
        return self._request("POST", "/v1/forecast", payload)

    def global_forecast(
        self,
        series: dict[str, pd.DataFrame],
        periods: int = 14,
        config: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        mapped = {sid: self._df_to_records(df) for sid, df in series.items()}
        return self._request(
            "POST",
            "/v1/global/forecast",
            {"series": mapped, "periods": periods, "config": config or {}},
        )

    def hierarchical_forecast(
        self,
        hierarchy: dict[str, list[str]],
        bottom_series: dict[str, pd.DataFrame],
        periods: int = 14,
        method: str = "mint",
        config: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        mapped = {sid: self._df_to_records(df) for sid, df in bottom_series.items()}
        return self._request(
            "POST",
            "/v1/hierarchical/forecast",
            {
                "hierarchy": hierarchy,
                "bottom_series": mapped,
                "periods": periods,
                "method": method,
                "config": config or {},
            },
        )

    def backtest(
        self,
        df: pd.DataFrame,
        horizon: int = 21,
        initial: Optional[int] = None,
        period: Optional[int] = None,
        strategy: str = "expanding",
        config: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "data": self._df_to_records(df),
            "horizon": horizon,
            "strategy": strategy,
            "config": config or {},
        }
        if initial is not None:
            payload["initial"] = initial
        if period is not None:
            payload["period"] = period
        return self._request("POST", "/v1/backtest", payload)

    def train_model(
        self,
        name: str,
        df: Optional[pd.DataFrame] = None,
        dataset_id: Optional[str] = None,
        config: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {"name": name, "config": config or {}}
        if dataset_id is not None:
            payload["dataset_id"] = dataset_id
        elif df is not None:
            payload["data"] = self._df_to_records(df)
        return self._request("POST", "/v1/models/train", payload)

    def predict_model(
        self, model_id: str, periods: int = 30, include_history: bool = False
    ) -> dict[str, Any]:
        return self._request(
            "POST",
            f"/v1/models/{model_id}/predict",
            {"periods": periods, "include_history": include_history},
        )

    def detect_anomalies(self, df: pd.DataFrame, z_threshold: float = 3.5) -> dict[str, Any]:
        return self._request(
            "POST",
            "/v1/detect/anomalies",
            {"data": self._df_to_records(df), "z_threshold": z_threshold},
        )

    def detect_changepoints(self, df: pd.DataFrame, penalty: float = 0.05) -> dict[str, Any]:
        return self._request(
            "POST",
            "/v1/detect/changepoints",
            {"data": self._df_to_records(df), "penalty": penalty},
        )

    def create_api_key(
        self, name: str, role: str = "analyst", expires_in_days: Optional[int] = None
    ) -> dict[str, Any]:
        body: dict[str, Any] = {"name": name, "role": role}
        if expires_in_days is not None:
            body["expires_in_days"] = expires_in_days
        return self._request("POST", "/v1/api-keys", body)

    def rotate_api_key(
        self, key_id: str, expires_in_days: Optional[int] = None
    ) -> dict[str, Any]:
        body: dict[str, Any] = {}
        if expires_in_days is not None:
            body["expires_in_days"] = expires_in_days
        return self._request("POST", f"/v1/api-keys/{key_id}/rotate", body)

    def revoke_api_key(self, key_id: str) -> dict[str, Any]:
        return self._request("DELETE", f"/v1/api-keys/{key_id}")

    def billing_status(self) -> dict[str, Any]:
        return self._request("GET", "/v1/billing/status")

    def billing_checkout(self, plan: str = "pro", success_url: Optional[str] = None) -> dict[str, Any]:
        body: dict[str, Any] = {"plan": plan}
        if success_url:
            body["success_url"] = success_url
        return self._request("POST", "/v1/billing/checkout", body)

    def billing_portal(self, return_url: Optional[str] = None) -> dict[str, Any]:
        return self._request("POST", "/v1/billing/portal", {"return_url": return_url} if return_url else {})

    def export_audit(self, limit: int = 200) -> dict[str, Any]:
        return self._request("GET", f"/v1/audit?limit={limit}")

    def get_usage(self) -> dict[str, Any]:
        return self._request("GET", "/v1/usage")

    def delete_tenant(self) -> dict[str, Any]:
        return self._request("DELETE", "/v1/tenant")
