"""Unit tests for the official KramaClient Python SDK."""

import json
import runpy
import ssl
import sys
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

import httpx
import pandas as pd
import pytest

from krama.cli import main as cli_main
from krama.client import DEFAULT_BASE_URL, KramaApiError, KramaClient


def _sample_df(rows: int = 10) -> pd.DataFrame:
    dates = pd.date_range("2026-01-01", periods=rows, freq="D")
    return pd.DataFrame({"ds": dates, "y": [100.0 + i * 1.5 for i in range(rows)]})


def test_krama_client_defaults_to_production_edge():
    client = KramaClient(api_key="krm_live_test")
    assert client.base_url == DEFAULT_BASE_URL
    assert client.base_url == "https://krama.anagatam.workers.dev"


def test_krama_client_full_workflow_with_mock_transport():
    calls = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append((request.method, request.url.path, request.headers.get("X-API-Key")))
        if request.url.path == "/v1/forecast":
            payload = json.loads(request.content.decode())
            return httpx.Response(
                200,
                json={"model_type": "krama", "n_forecast": payload["periods"], "forecast": []},
            )
        if request.url.path == "/v1/global/forecast":
            payload = json.loads(request.content.decode())
            return httpx.Response(200, json={"n_series": len(payload["series"]), "forecasts": {}})
        if request.url.path == "/v1/billing/portal":
            return httpx.Response(200, json={"status": "portal_ready", "portal_url": "https://billing.stripe.com/session"})
        if request.url.path == "/v1/api-keys/key_old/rotate":
            return httpx.Response(201, json={"key_id": "key_new", "replaced_key_id": "key_old", "api_key": "krm_live_new"})
        if request.url.path == "/v1/quota-error":
            return httpx.Response(402, json={"detail": "Monthly quota reached", "request_id": "req_123"})
        return httpx.Response(200, json={"ok": True})

    http_client = httpx.Client(base_url="https://api.test", transport=httpx.MockTransport(handler))
    with KramaClient(base_url="https://api.test", api_key="krm_live_abc", _http_client=http_client) as client:
        fc = client.forecast(_sample_df(12), periods=7, config={"model_type": "theta"})
        assert fc["n_forecast"] == 7

        fc_raw = client.forecast(
            data=[{"ds": "2026-01-01", "y": 100.0}, {"ds": "2026-01-02", "y": 104.0}],
            periods=4,
            model_type="krama",
            robust=True,
            interval_width=0.9,
        )
        assert fc_raw["n_forecast"] == 4

        glob = client.global_forecast({"a": _sample_df(6), "b": _sample_df(6)}, periods=5)
        assert glob["n_series"] == 2

        portal = client.billing_portal("https://krama.dev/#app")
        assert portal["portal_url"].startswith("https://billing.stripe.com")

        rotated = client.rotate_api_key("key_old", expires_in_days=90)
        assert rotated["key_id"] == "key_new"
        assert rotated["api_key"] == "krm_live_new"

        with pytest.raises(KramaApiError) as err:
            client._request("GET", "/v1/quota-error")
        assert err.value.status_code == 402
        assert err.value.request_id == "req_123"

    assert all(hdr == "krm_live_abc" for _, _, hdr in calls)


def test_krama_cli_version_and_cloud_forecast(tmp_path):
    assert cli_main(["version"]) == 0

    csv_in = tmp_path / "series.csv"
    csv_out = tmp_path / "fc.csv"
    _sample_df(5).to_csv(csv_in, index=False)

    assert cli_main(["forecast", str(csv_in)]) == 1

    class _Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length).decode())
            assert self.headers.get("X-API-Key") == "krm_live_cli"
            assert payload["periods"] == 3
            body = json.dumps({
                "model_type": "krama",
                "forecast": [
                    {"ds": "2026-01-06", "yhat": 107.5, "yhat_lower": 105.0, "yhat_upper": 110.0}
                ],
            }).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_args):
            return

    server = ThreadingHTTPServer(("127.0.0.1", 0), _Handler)
    t = Thread(target=server.serve_forever, daemon=True)
    t.start()
    try:
        url = f"http://127.0.0.1:{server.server_address[1]}"
        rc = cli_main([
            "forecast",
            str(csv_in),
            "--api-key",
            "krm_live_cli",
            "--base-url",
            url,
            "--periods",
            "3",
            "--output",
            str(csv_out),
        ])
        assert rc == 0
        assert csv_out.exists()
        assert "107.5" in csv_out.read_text()

        audit_out = tmp_path / "audit.json"
        rc_stdout = cli_main([
            "forecast",
            str(csv_in),
            "--api-key",
            "krm_live_cli",
            "--base-url",
            url,
            "--periods",
            "3",
            "--audit-json",
            str(audit_out),
        ])
        assert rc_stdout == 0
        assert audit_out.exists()
        assert json.loads(audit_out.read_text())["model_type"] == "krama"
    finally:
        server.shutdown()
        server.server_close()


def test_krama_client_remaining_endpoints_and_urllib_transport(monkeypatch):
    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path == "/v1/tenants":
            return httpx.Response(201, json={"tenant_id": "ten_1", "api_key": "krm_live_new_owner"})
        if path == "/v1/auth/token":
            return httpx.Response(200, json={"access_token": "jwt_tok_123"})
        if path == "/v1/auth/me":
            assert request.headers.get("Authorization") == "Bearer jwt_tok_123"
            return httpx.Response(200, json={"tenant_id": "ten_1", "email": "u@example.com"})
        if path == "/v1/billing/status":
            return httpx.Response(200, json={"plan": "pro"})
        if path == "/v1/billing/checkout":
            return httpx.Response(200, json={"checkout_url": "https://checkout.stripe.com/c"})
        if path == "/v1/billing/portal":
            return httpx.Response(200, json={"portal_url": "https://billing.stripe.com/p"})
        if path == "/v1/api-keys":
            return httpx.Response(201, json={"key_id": "key_1"})
        if path == "/v1/api-keys/key_1":
            return httpx.Response(200, json={"revoked": True})
        if path == "/v1/models/train":
            return httpx.Response(201, json={"model_id": "mdl_1"})
        if path == "/v1/models/mdl_1/predict":
            return httpx.Response(200, json={"n_forecast": 5, "forecast": []})
        if path == "/v1/usage":
            return httpx.Response(200, json={"forecasts_used": 10})
        if path == "/v1/audit":
            return httpx.Response(200, json={"entries": [], "chain_valid": True})
        if path == "/v1/tenant":
            return httpx.Response(200, json={"deleted": True})
        return httpx.Response(200, json={"ok": True})

    http_client = httpx.Client(base_url="https://api.test", transport=httpx.MockTransport(handler))
    client = KramaClient(base_url="https://api.test", _http_client=http_client)

    created = client.signup("Acme Quant", "u@example.com", "Pass12345!", plan="pro", full_name="Alice")
    assert created["api_key"] == "krm_live_new_owner"
    assert client.api_key == "krm_live_new_owner"

    # Exercise Bearer token path in _headers()
    bearer_client = KramaClient(base_url="https://api.test", _http_client=http_client)
    tok = bearer_client.login("u@example.com", "Pass12345!")
    assert tok["access_token"] == "jwt_tok_123"
    assert bearer_client.me()["email"] == "u@example.com"
    assert bearer_client.change_password("Pass12345!", "NewPass123!")["ok"] is True

    df = _sample_df(8)
    assert client.upload_dataset("sales.csv", df)["ok"] is True
    assert client.forecast(dataset_id="ds_1", periods=7)["ok"] is True
    assert client.hierarchical_forecast({"Total": ["A"]}, {"A": df}, periods=7)["ok"] is True
    assert client.backtest(df, horizon=3, initial=4, period=2)["ok"] is True
    assert client.train_model("m1", df=df)["model_id"] == "mdl_1"
    assert client.train_model("m2", dataset_id="ds_1")["model_id"] == "mdl_1"
    assert client.predict_model("mdl_1", periods=5)["n_forecast"] == 5
    assert client.detect_anomalies(df)["ok"] is True
    assert client.detect_changepoints(df)["ok"] is True
    assert client.create_api_key("ci", role="analyst", expires_in_days=30)["key_id"] == "key_1"
    assert client.revoke_api_key("key_1")["revoked"] is True
    assert client.billing_status()["plan"] == "pro"
    assert client.billing_checkout(plan="pro", success_url="https://example.com/ok")["checkout_url"].startswith("https://")
    assert client.billing_portal()["portal_url"].startswith("https://")
    assert client.export_audit(limit=50)["chain_valid"] is True
    assert client.get_usage()["forecasts_used"] == 10
    assert client.delete_tenant()["deleted"] is True

    # Real urllib.request HTTP transport (JSON 200, JSON 422, non-JSON 502)
    class _UrllibHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path == "/v1/ok":
                body = json.dumps({"status": "ok"}).encode()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            elif self.path == "/v1/json-err":
                body = json.dumps({"detail": "bad series", "request_id": "req_json"}).encode()
                self.send_response(422)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            else:
                body = b"Bad Gateway"
                self.send_response(502)
                self.send_header("Content-Type", "text/plain")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

        def log_message(self, *_args):
            return

    server = ThreadingHTTPServer(("127.0.0.1", 0), _UrllibHandler)
    t = Thread(target=server.serve_forever, daemon=True)
    t.start()
    try:
        raw_client = KramaClient(base_url=f"http://127.0.0.1:{server.server_address[1]}", api_key="krm_live_raw")
        assert raw_client._request("GET", "/v1/ok")["status"] == "ok"

        with pytest.raises(KramaApiError) as err_json:
            raw_client._request("GET", "/v1/json-err")
        assert err_json.value.status_code == 422
        assert err_json.value.request_id == "req_json"

        with pytest.raises(KramaApiError) as err_text:
            raw_client._request("GET", "/v1/text-err")
        assert err_text.value.status_code == 502
        assert err_text.value.detail == "Bad Gateway"
        assert err_text.value.request_id is None
    finally:
        server.shutdown()
        server.server_close()

    # CLI __main__ entrypoint
    monkeypatch.setattr(sys, "argv", ["krama", "version"])
    with pytest.raises(SystemExit) as sys_exit:
        runpy.run_module("krama.cli", run_name="__main__")
    assert sys_exit.value.code == 0


def test_krama_client_enforces_tls_13_on_https(monkeypatch):
    strict_client = KramaClient(api_key="krm_live_tls")
    ctx = strict_client._ssl_context()
    assert ctx is not None
    assert ctx.minimum_version == ssl.TLSVersion.TLSv1_3

    relaxed_client = KramaClient(api_key="krm_live_tls", enforce_tls_13=False)
    assert relaxed_client._ssl_context() is None

    captured_contexts = []

    class _DummyResp:
        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def read(self):
            return b'{"status":"ok"}'

    def fake_urlopen(req, timeout=30.0, context=None):
        captured_contexts.append(context)
        return _DummyResp()

    monkeypatch.setattr(urllib.request, "urlopen", fake_urlopen)
    out = strict_client._request("GET", "/health")
    assert out == {"status": "ok"}
    assert len(captured_contexts) == 1
    assert captured_contexts[0] is not None
    assert captured_contexts[0].minimum_version == ssl.TLSVersion.TLSv1_3
