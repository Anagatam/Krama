# Contributing to Krama

Thank you for contributing to `krama-forecast` and the Krama API Portal!

## Repository Layout

- `krama/`: Public thin Python SDK (`KramaClient`, `KramaApiError`) and CLI (`krama`).
- `tests/`: Unit & transport tests for the Python SDK and CLI.
- `krama-web/`: React + TypeScript Developer Portal & Documentation web app.
- `docs/`: ReadTheDocs / Material for MkDocs documentation source.

## Local Development Setup

### Python SDK & CLI

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev,saas]"
pytest tests/ -v
```

### Web Portal (`krama-web`)

```bash
cd krama-web
npm ci
npm run build
```

## Pull Request Checklist

1. Run `pytest tests/ -v` and ensure all tests pass cleanly.
2. Run `cd krama-web && npm run build` (`tsc && vite build`) with zero TypeScript or bundler errors.
3. Update `docs/` and `README.md` if public SDK signatures, CLI flags, or API endpoints changed.
4. Keep proprietary engine weights or server secrets out of commits and pull requests.
