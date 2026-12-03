# CLI Reference

Installing `krama-forecast` exposes the `krama` command-line executable.

## Commands

### `krama version`

Print the installed SDK version in JSON:

```bash
krama version
```

### `krama forecast <input.csv>`

Run a managed cloud forecast on a CSV file and print or save predictions.

```bash
export KRAMA_API_KEY="krm_live_your_key"

krama forecast sales.csv \
  --periods 14 \
  --model-type krama \
  --growth linear \
  --seasonality-mode additive \
  --robust \
  --output forecast.csv \
  --audit-json audit.json
```

#### Options

| Flag | Default | Description |
| :--- | :--- | :--- |
| `input` | Required | Path to input CSV file containing date & value columns |
| `--api-key` | `$KRAMA_API_KEY` | Krama API key (`X-API-Key`) |
| `--base-url` | `https://krama.anagatam.workers.dev` | Krama API base URL |
| `--periods` | `30` | Forecast horizon |
| `--model-type` | `krama` | Engine (`krama`, `theta`, `holt_winters`, `ridge_ar`, `neural_krama`, `boosted_krama`, `intermittent`, `auto`) |
| `--ds-col` | `ds` / col `0` | Timestamp column name |
| `--y-col` | `y` / col `1` | Numeric target column name |
| `--growth` | `linear` | `linear`, `logistic`, or `flat` |
| `--seasonality-mode` | `additive` | `additive` or `multiplicative` |
| `--robust` | `false` | Enable pseudo-Huber outlier robustness |
| `--output` | stdout | Write CSV forecast output to file |
| `--audit-json` | unset | Save full raw API JSON response and diagnostics |
