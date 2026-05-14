# 🌽 CropBasis

**Regional Commodity Basis Risk Intelligence**

Fuses real satellite NDVI anomalies, CME futures spreads, and Kalshi prediction
market signals into a per-district Basis Risk Index (BRI) — mapped, forecast, and exportable.

[![CI](https://github.com/YOUR_ORG/cropbasis/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_ORG/cropbasis/actions)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_ORG/cropbasis)

---

## Architecture

```
cropbasis/
├── api/                        # Python serverless functions (Vercel)
│   ├── analyze.py              # POST /api/analyze  — main BRI pipeline
│   ├── forecast.py             # POST /api/forecast — ARIMAX basis forecast
│   ├── kalshi.py               # GET  /api/kalshi   — prediction market signal
│   ├── data/
│   │   ├── crd.py              # USDA NASS CRD boundary loader
│   │   ├── ndvi.py             # Sentinel-2 NDVI via Planetary Computer STAC
│   │   ├── futures.py          # yfinance CME futures + NASS cash prices
│   │   ├── kalshi.py           # Kalshi market scraper + PMD calculator
│   │   └── forecast.py         # ARIMAX(1,0,1)(1,0,1)₅₂ + NDVI exog
│   └── utils/
│       └── scoring.py          # 3-component BRI composite index
├── src/                        # Next.js 14 frontend
│   ├── app/
│   │   ├── layout.tsx
│   │   └── page.tsx            # Main page (tabs: Map · Table · Forecast · Kalshi · Export)
│   ├── components/
│   │   ├── Sidebar.tsx         # All controls (crop, date, threshold, cash prices)
│   │   ├── BRIMap.tsx          # Leaflet choropleth (client-only)
│   │   ├── RiskTable.tsx       # Sortable top-10 risk table
│   │   ├── ForecastChart.tsx   # Plotly ARIMAX forecast with 80% PI band
│   │   ├── KalshiPanel.tsx     # PMD gauge + market summary table
│   │   ├── ExportPanel.tsx     # CSV + GeoJSON + forecast CSV download
│   │   └── MetricCard.tsx      # Summary metric display
│   ├── lib/
│   │   ├── api.ts              # Typed fetch wrappers for all 3 endpoints
│   │   └── colors.ts           # BRI → hex colour ramp
│   └── types/index.ts          # Shared TypeScript interfaces
├── tests/
│   └── test_scoring.py         # 8 pytest unit tests (no network required)
├── .github/workflows/ci.yml    # GitHub Actions: type-check + lint + build + pytest
├── vercel.json                 # Vercel routing config
├── requirements.txt            # Python deps for serverless functions
├── package.json
└── .env.example
```

---

## Data Pipeline

```
Sentinel-2 L2A  (Planetary Computer STAC — free, anonymous)
  └─▶ NDVI per CRD centroid  →  z-score vs 5-yr same-week baseline

CME Futures  via yfinance  (ZC=F / ZS=F / ZW=F)
  └─▶ real front-month settlement + 2-yr weekly history

Cash prices  (NASS QuickStats API  or  user CSV upload)
  └─▶ basis = cash − futures  per USDA Crop Reporting District

Kalshi prediction markets  (trading-api.kalshi.com)
  └─▶ PMD z-score = |kalshi_implied_yield − WASDE| / σ_hist

ARIMAX(1,0,1)(1,0,1)₅₂  basis forecast  +  NDVI lag-2 exog
  └─▶ 4-week-ahead forecast with 80% prediction intervals

BRI = 0.50 × |NDVI z-score|  +  0.35 × |basis deviation|  +  0.15 × PMD
  └─▶ Choropleth map  ·  Risk table  ·  Forecast chart  ·  Export
```

---

## Deploy to Vercel

### 1. Clone and push to GitHub

```bash
git clone https://github.com/YOUR_ORG/cropbasis
cd cropbasis
# ... edit, then push
git push origin main
```

### 2. Import to Vercel

Click the **Deploy with Vercel** button above, or:

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repo
3. Framework: **Next.js** (auto-detected)
4. Set environment variables (see below)
5. Deploy

### 3. Environment variables

Set these in Vercel Dashboard → Settings → Environment Variables:

| Variable | Required | Description |
|---|---|---|
| `NASS_API_KEY` | Yes* | Free key from [quickstats.nass.usda.gov/api](https://quickstats.nass.usda.gov/api) |
| `KALSHI_API_KEY` | No | Enhances rate limits; free at [kalshi.com](https://kalshi.com/sign-up) |
| `PC_SDK_SUBSCRIPTION_KEY` | No | Planetary Computer subscription (higher STAC rate limits) |

*Required if users don't upload their own cash price CSV.

---

## Local Development

```bash
# Install Node deps
npm install

# Install Python deps (for running API functions locally)
pip install -r requirements.txt

# Copy env file
cp .env.example .env.local
# Edit .env.local and add your NASS_API_KEY

# Run Next.js dev server
npm run dev
# → http://localhost:3000

# Run Python API functions locally (separate terminal)
# Vercel CLI handles this automatically:
npm i -g vercel
vercel dev
```

### Running tests

```bash
# Python unit tests (no network needed)
python -m pytest tests/ -v

# TypeScript type check
npm run type-check

# Lint
npm run lint
```

---

## Cash Price CSV Format

If you don't have a NASS API key, upload a CSV with these columns:

```csv
crd_id,cash_price
1901,462.5
1902,471.0
1903,458.0
```

- `crd_id` — matches USDA NASS CRD district codes (4-digit: state FIPS + district)
- `cash_price` — local elevator cash price in **cents per bushel**

---

## BRI Formula

```
BRI = w_ndvi  × normalize(|NDVI z-score|)
    + w_basis × normalize(|basis − median_basis|)
    + w_pmd   × normalize(Kalshi PMD z-score)
```

Weights when Kalshi markets are active: **0.50 / 0.35 / 0.15**  
Weights when no Kalshi markets: **0.60 / 0.40 / 0.00**

Risk tiers: Low (0–0.25) · Moderate (0.25–0.50) · High (0.50–0.75) · Severe (0.75–1.0)

---

## API Reference

### `POST /api/analyze`

**Content-Type:** `multipart/form-data`

| Field | Type | Required | Description |
|---|---|---|---|
| `crop` | string | Yes | `"Corn"` \| `"Soybeans"` \| `"Wheat"` |
| `end_date` | string | Yes | `"YYYY-MM-DD"` |
| `ndvi_threshold` | float | No | Default `-1.5` |
| `state_filter` | string | No | Comma-separated state abbrevs |
| `nass_api_key` | string | No* | NASS QuickStats key |
| `cash_csv` | file | No* | CSV with crd_id, cash_price |
| `pmd_zscore` | float | No | From `/api/kalshi`, default `0` |

*One of `nass_api_key` or `cash_csv` is required.

**Response:**
```json
{
  "geojson":    { "type": "FeatureCollection", "features": [...] },
  "top_risk":   [ { "crd_id": "...", "bri": 0.82, "risk_label": "Severe", ... } ],
  "futures_px": 487.5,
  "summary":    { "avg_bri": 0.41, "n_severe": 2, "n_high": 8, "n_stressed": 14, "n_crds": 127 }
}
```

### `POST /api/forecast`

```json
{ "crop": "Corn", "cash_price": 470.0, "futures_px": 487.5, "ndvi_zscore_mean": -0.8 }
```

**Response:**
```json
{
  "forecast_df": [
    { "date": "2025-05-23", "forecast": -14.2, "lower_80": -18.1, "upper_80": -10.3 }
  ],
  "current_basis": -17.5,
  "forecast_4wk": -14.2,
  "forecast_bias": 3.3,
  "model_aic": 218.4,
  "exog_used": true
}
```

### `GET /api/kalshi?crop=Corn`

**Response:**
```json
{
  "kalshi_implied_yield": 178.2,
  "wasde_yield": 179.3,
  "pmd_zscore": 0.092,
  "n_markets": 3,
  "market_summaries": [...]
}
```

---

## Vercel Function Limits

| Concern | Detail |
|---|---|
| Max duration | 300s (configured in `vercel.json`) — sufficient for ~50-CRD NDVI fetch |
| Memory | 1 GB default — adequate for GeoPandas + rasterio |
| Cold start | ~4s for Python functions; NDVI is the bottleneck (parallelised) |
| CRD cache | CRD boundaries cached in `/tmp` — persists across warm invocations |
| NDVI cache | `@lru_cache` on PC STAC queries — reuses baseline scenes within one invocation |
