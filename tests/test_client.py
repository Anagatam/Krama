"""Unit tests for the official KramaClient Python SDK."""

import json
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
    finally:
        server.shutdown()
        server.server_close()
