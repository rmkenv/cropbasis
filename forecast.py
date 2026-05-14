"""
api/forecast.py
POST /api/forecast
Body JSON: { crop, cash_price, futures_px, ndvi_zscore_mean }
Returns:   { forecast_df, current_basis, forecast_4wk, forecast_bias, model_aic, exog_used }
"""

import json
import os
import sys
import traceback
from http.server import BaseHTTPRequestHandler

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(__file__))

from data.futures  import fetch_futures_history
from data.forecast import forecast_basis, build_district_basis_history


class handler(BaseHTTPRequestHandler):

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin",  "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", 0))
            body   = json.loads(self.rfile.read(length))
            result = _run_forecast(body)
            self._json(200, result)
        except Exception as exc:
            traceback.print_exc()
            self._json(500, {"error": str(exc)})

    def _json(self, status, data):
        payload = json.dumps(data, default=str).encode()
        self.send_response(status)
        self.send_header("Content-Type",                 "application/json")
        self.send_header("Access-Control-Allow-Origin",  "*")
        self.send_header("Content-Length",               str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


def _run_forecast(body: dict) -> dict:
    crop             = body.get("crop", "Corn")
    cash_price       = float(body["cash_price"])
    futures_px       = float(body["futures_px"])
    ndvi_zscore_mean = float(body.get("ndvi_zscore_mean", 0.0))

    futures_hist = fetch_futures_history(crop, weeks=104)

    basis_series = build_district_basis_history(futures_hist, cash_price, futures_px)

    ndvi_hist = pd.DataFrame(
        {"ndvi_zscore": [ndvi_zscore_mean] * len(futures_hist)},
        index=futures_hist.index,
    )

    return forecast_basis(basis_series, ndvi_hist, crop)
