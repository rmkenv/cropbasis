"""
api/kalshi.py
GET /api/kalshi?crop=Corn
Returns: { kalshi_implied_yield, wasde_yield, pmd_zscore, n_markets, market_summaries }
"""

import json
import os
import sys
import traceback
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

sys.path.insert(0, os.path.dirname(__file__))

from data.kalshi import fetch_kalshi_yield_signal


class handler(BaseHTTPRequestHandler):

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin",  "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        try:
            qs   = parse_qs(urlparse(self.path).query)
            crop = qs.get("crop", ["Corn"])[0]
            self._json(200, fetch_kalshi_yield_signal(crop))
        except Exception as exc:
            traceback.print_exc()
            self._json(500, {"error": str(exc)})

    def _json(self, status, data):
        payload = json.dumps(data, default=str).encode()
        self.send_response(status)
        self.send_header("Content-Type",                "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length",              str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)
