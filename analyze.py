"""
api/analyze.py
Vercel Python serverless function — main analysis endpoint.

POST /api/analyze
Body (multipart/form-data OR JSON):
  crop          : "Corn" | "Soybeans" | "Wheat"
  end_date      : "YYYY-MM-DD"
  ndvi_threshold: float  (default -1.5)
  state_filter  : comma-separated state abbreviations (optional)
  nass_api_key  : string (optional, falls back to env NASS_API_KEY)
  cash_csv      : file upload (optional, replaces NASS prices)
  pmd_zscore    : float  (from /api/kalshi, passed in to avoid double-fetch)

Returns JSON:
  {
    geojson    : FeatureCollection with BRI attributes per CRD
    top_risk   : list[dict]  top-10 districts
    futures_px : float
    summary    : { avg_bri, n_severe, n_high, n_stressed, avg_basis }
  }
"""

import json
import os
import sys
import traceback
from datetime import datetime
from http.server import BaseHTTPRequestHandler

# Make sibling packages importable from /api
sys.path.insert(0, os.path.dirname(__file__))

from data.crd     import load_crd_boundaries, join_data_to_crds
from data.ndvi    import fetch_ndvi_for_crds
from data.futures import (fetch_futures_price, fetch_nass_cash_prices,
                           build_cash_prices_from_nass,
                           load_cash_prices_from_upload, compute_basis)
from utils.scoring import compute_bri, top_risk_table


class handler(BaseHTTPRequestHandler):

    def do_OPTIONS(self):
        self._cors()
        self.end_headers()

    def do_POST(self):
        try:
            body = self._read_body()
            result = _run_pipeline(body)
            self._json(200, result)
        except Exception as exc:
            traceback.print_exc()
            self._json(500, {"error": str(exc)})

    def do_GET(self):
        self._json(405, {"error": "Use POST"})

    # ── helpers ────────────────────────────────────────────────────────────────

    def _cors(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin",  "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _json(self, status: int, data: dict):
        payload = json.dumps(data, default=str).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def _read_body(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        raw    = self.rfile.read(length)
        ct     = self.headers.get("Content-Type", "")
        if "application/json" in ct:
            return json.loads(raw)
        # multipart — parse with cgi module
        import cgi, io
        environ = {
            "REQUEST_METHOD": "POST",
            "CONTENT_TYPE":   ct,
            "CONTENT_LENGTH": str(length),
        }
        form = cgi.FieldStorage(
            fp=io.BytesIO(raw), environ=environ, keep_blank_values=True,
        )
        out = {}
        for key in form.keys():
            field = form[key]
            if hasattr(field, "file") and field.filename:
                out[key] = field.file.read()   # bytes for file upload
            else:
                out[key] = field.value
        return out


def _run_pipeline(body: dict) -> dict:
    crop           = body.get("crop", "Corn")
    end_date_str   = body.get("end_date", datetime.now().strftime("%Y-%m-%d"))
    ndvi_threshold = float(body.get("ndvi_threshold", -1.5))
    state_raw      = body.get("state_filter", "")
    nass_key       = body.get("nass_api_key", "") or os.environ.get("NASS_API_KEY", "")
    pmd_zscore     = float(body.get("pmd_zscore", 0.0))
    cash_csv_bytes = body.get("cash_csv")          # bytes | None

    target_date  = datetime.strptime(end_date_str, "%Y-%m-%d")
    state_filter = [s.strip().upper() for s in state_raw.split(",") if s.strip()] or None

    # 1. CRD boundaries
    crd_gdf = load_crd_boundaries(crop=crop, state_filter=state_filter)

    # 2. NDVI — masked to CDL-confirmed crop pixels only
    ndvi_df = fetch_ndvi_for_crds(crd_gdf, target_date, crop=crop)

    # 3. Futures
    futures_px = fetch_futures_price(crop)

    # 4. Cash prices
    if cash_csv_bytes:
        cash_df = load_cash_prices_from_upload(
            cash_csv_bytes if isinstance(cash_csv_bytes, bytes)
            else cash_csv_bytes.encode()
        )
    elif nass_key:
        nass_state = fetch_nass_cash_prices(crop, nass_key)
        cash_df    = build_cash_prices_from_nass(nass_state, crd_gdf)
    else:
        raise ValueError(
            "cash_csv or nass_api_key is required to compute basis."
        )

    # 5. Basis + join
    basis_df = compute_basis(cash_df, futures_px)
    joined   = join_data_to_crds(crd_gdf, ndvi_df, basis_df)

    # 6. BRI scoring
    result = compute_bri(joined, ndvi_threshold=ndvi_threshold, pmd_zscore=pmd_zscore)

    # 7. Build response
    geojson = json.loads(result.to_json())

    summary = {
        "avg_bri":    round(float(result["bri"].mean()), 4),
        "n_severe":   int((result["risk_label"] == "Severe").sum()),
        "n_high":     int((result["risk_label"] == "High").sum()),
        "n_stressed": int(result["ndvi_stress_flag"].sum()),
        "avg_basis":  round(float(result["basis"].mean()), 2),
        "n_crds":     len(result),
    }

    return {
        "geojson":    geojson,
        "top_risk":   top_risk_table(result, n=10),
        "futures_px": futures_px,
        "summary":    summary,
    }
