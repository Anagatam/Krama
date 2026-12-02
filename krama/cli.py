"""
Krama CLI — Thin API Command-Line Interface for Krama Cloud Forecasting
"""

from __future__ import annotations

import argparse
import json
import os
import sys

import pandas as pd

from krama import DEFAULT_BASE_URL, KramaClient, __version__


def _cmd_forecast(args: argparse.Namespace) -> int:
    api_key = args.api_key or os.environ.get("KRAMA_API_KEY")
    if not api_key:
        print("Error: Provide --api-key or set KRAMA_API_KEY environment variable.", file=sys.stderr)
        return 1

    df = pd.read_csv(args.input)
    ds_col = args.ds_col or ("ds" if "ds" in df.columns else df.columns[0])
    y_col = args.y_col or ("y" if "y" in df.columns else df.columns[1])
    norm = df[[ds_col, y_col]].rename(columns={ds_col: "ds", y_col: "y"})

    client = KramaClient(base_url=args.base_url, api_key=api_key)
    result = client.forecast(
        df=norm,
        periods=args.periods,
        model_type=args.model_type,
        robust=args.robust,
        config={"growth": args.growth, "seasonality_mode": args.seasonality_mode},
    )
    out_df = pd.DataFrame(result.get("forecast", []))

    if args.output:
        out_df.to_csv(args.output, index=False)
        print(f"Saved {len(out_df)} forecasted rows to {args.output}")
    else:
        print(out_df.to_string(index=False))

    if args.audit_json:
        with open(args.audit_json, "w", encoding="utf-8") as fh:
            json.dump(result, fh, indent=2)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="krama",
        description="Krama — Official Cloud Forecasting API CLI",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_ver = sub.add_parser("version", help="Print Krama SDK version")
    p_ver.set_defaults(func=lambda _args: print(json.dumps({"krama": __version__})) or 0)

    p_fc = sub.add_parser("forecast", help="Run a cloud forecast via Krama API key")
    p_fc.add_argument("input", help="Path to CSV file")
    p_fc.add_argument("--api-key", default=None, help="Krama API key (or set KRAMA_API_KEY)")
    p_fc.add_argument("--base-url", default=DEFAULT_BASE_URL, help="Krama API base URL")
    p_fc.add_argument("--periods", type=int, default=30)
    p_fc.add_argument("--model-type", default="krama")
    p_fc.add_argument("--ds-col", default=None)
    p_fc.add_argument("--y-col", default=None)
    p_fc.add_argument("--growth", default="linear", choices=("linear", "logistic", "flat"))
    p_fc.add_argument(
        "--seasonality-mode",
        default="additive",
        choices=("additive", "multiplicative"),
    )
    p_fc.add_argument("--robust", action="store_true")
    p_fc.add_argument("--output", default=None, help="Output CSV path")
    p_fc.add_argument("--audit-json", default=None, help="Optional response JSON path")
    p_fc.set_defaults(func=_cmd_forecast)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args) or 0)


if __name__ == "__main__":
    sys.exit(main())
