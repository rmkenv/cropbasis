# 🌽 CropBasis

Regional Commodity Basis Risk Intelligence — Streamlit Cloud deployment.

## Deploy to Streamlit Cloud

1. Push this repo to GitHub
2. Go to [share.streamlit.io](https://share.streamlit.io) → New app
3. Select your repo, branch `main`, file `app.py`
4. Add secrets under **App Settings → Secrets**:

```toml
NASS_API_KEY = "your_key_here"          # required
PC_SDK_SUBSCRIPTION_KEY = ""            # optional
KALSHI_API_KEY = ""                     # optional
```

5. Click Deploy

## Local development

```bash
pip install -r requirements.txt

# Add your keys
cp .streamlit/secrets.toml .streamlit/secrets.toml
# edit secrets.toml with your NASS_API_KEY

streamlit run app.py
```

## Structure

```
app.py                  ← Streamlit entry point
data/
  crd.py               ← USDA CRD boundaries (cached to /tmp)
  ndvi.py              ← Sentinel-2 NDVI via Planetary Computer, CDL-masked
  futures.py           ← yfinance CME futures + NASS QuickStats cash prices
  kalshi.py            ← Kalshi prediction market divergence
  forecast.py          ← ARIMAX(1,0,1)(1,0,1)₅₂ basis forecast
utils/
  scoring.py           ← 3-component BRI composite index
.streamlit/
  config.toml          ← dark theme
  secrets.toml         ← local secrets (gitignored)
requirements.txt
```

## API Keys

| Key | Required | Where to get |
|-----|----------|-------------|
| `NASS_API_KEY` | Yes (unless uploading CSV) | [quickstats.nass.usda.gov/api](https://quickstats.nass.usda.gov/api) — free, instant |
| `PC_SDK_SUBSCRIPTION_KEY` | No | [planetarycomputer.microsoft.com](https://planetarycomputer.microsoft.com) — free |
| `KALSHI_API_KEY` | No | [kalshi.com](https://kalshi.com) — free |
