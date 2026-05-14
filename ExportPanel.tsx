"use client";

import type { AnalyzeResult, ForecastResult } from "@/types";

interface Props {
  result: AnalyzeResult;
  forecast: ForecastResult | null;
  crop: string;
}

export default function ExportPanel({ result, forecast, crop }: Props) {
  const today = new Date().toISOString().slice(0, 10);

  function downloadJSON(data: unknown, filename: string) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    trigger(blob, filename);
  }

  function downloadCSV(rows: Record<string, unknown>[], filename: string) {
    if (!rows.length) return;
    const cols = Object.keys(rows[0]);
    const csv  = [
      cols.join(","),
      ...rows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? "")).join(",")),
    ].join("\n");
    trigger(new Blob([csv], { type: "text/csv" }), filename);
  }

  function trigger(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a   = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  }

  const bri_rows = result.top_risk as Record<string, unknown>[];
  const geojson  = result.geojson;

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-xs text-muted uppercase tracking-widest">Export Results</h3>

      <div className="grid grid-cols-3 gap-3">
        <ExportCard
          title="BRI Data CSV"
          description={`${result.summary.n_crds} CRDs with NDVI, basis, and BRI scores`}
          onClick={() => downloadCSV(bri_rows, `cropbasis_${crop.toLowerCase()}_${today}.csv`)}
          icon="📄"
        />
        <ExportCard
          title="BRI GeoJSON"
          description="Full geometries + attributes, ready for QGIS / ArcGIS"
          onClick={() => downloadJSON(geojson, `cropbasis_${crop.toLowerCase()}_${today}.geojson`)}
          icon="🗺"
        />
        {forecast && (
          <ExportCard
            title="Forecast CSV"
            description="4-week ARIMAX basis forecast with 80% prediction intervals"
            onClick={() => downloadCSV(forecast.forecast_df as unknown as Record<string, unknown>[], `forecast_${crop.toLowerCase()}_${today}.csv`)}
            icon="📈"
          />
        )}
      </div>

      <div className="bg-surface border border-border rounded-md px-4 py-3 text-[0.65rem] text-muted">
        <span className="text-amber font-semibold">Data sources:</span>{" "}
        Sentinel-2 L2A via Planetary Computer STAC · CME futures via yfinance ·
        USDA NASS QuickStats · Kalshi prediction markets · USDA CRD boundaries (NASS ArcGIS)
        <br />
        Generated: {new Date().toLocaleString()} · Crop: {crop} · CRDs: {result.summary.n_crds}
      </div>
    </div>
  );
}

function ExportCard({
  title, description, onClick, icon,
}: { title: string; description: string; onClick: () => void; icon: string }) {
  return (
    <button
      onClick={onClick}
      className="bg-surface border border-border rounded-md px-4 py-4 text-left hover:border-amber/50 hover:bg-surface/80 transition-all group flex flex-col gap-1.5"
    >
      <span className="text-2xl">{icon}</span>
      <span className="text-sm font-semibold text-text group-hover:text-amber transition-colors">{title}</span>
      <span className="text-[0.65rem] text-muted">{description}</span>
      <span className="text-[0.62rem] text-amber/70 mt-1">⬇ Download</span>
    </button>
  );
}
