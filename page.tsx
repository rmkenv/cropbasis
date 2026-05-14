"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import type {
  AnalyzeResult, ForecastResult, KalshiResult, AnalyzeParams, Crop,
} from "@/types";
import { runAnalysis, runForecast, fetchKalshi } from "@/lib/api";
import Sidebar      from "@/components/Sidebar";
import MetricCard   from "@/components/MetricCard";
import RiskTable    from "@/components/RiskTable";
import ForecastChart from "@/components/ForecastChart";
import KalshiPanel  from "@/components/KalshiPanel";
import ExportPanel  from "@/components/ExportPanel";

// Map is client-only (Leaflet has no SSR support)
const BRIMap = dynamic(() => import("@/components/BRIMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center text-muted text-xs">
      Loading map…
    </div>
  ),
});

type Tab = "map" | "table" | "forecast" | "kalshi" | "export";

export default function HomePage() {
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);
  const [tab,      setTab]      = useState<Tab>("map");
  const [crop,     setCrop]     = useState<Crop>("Corn");

  const [result,   setResult]   = useState<AnalyzeResult   | null>(null);
  const [forecast, setForecast] = useState<ForecastResult  | null>(null);
  const [kalshi,   setKalshi]   = useState<KalshiResult    | null>(null);

  const handleRun = useCallback(async (params: AnalyzeParams) => {
    setLoading(true);
    setError(null);
    setCrop(params.crop);

    try {
      // Step 1: Kalshi (fast, independent)
      let pmd = 0;
      try {
        const k = await fetchKalshi(params.crop);
        setKalshi(k);
        pmd = k.pmd_zscore;
      } catch {
        setKalshi(null);
      }

      // Step 2: Main analysis (NDVI + futures + BRI)
      const analysis = await runAnalysis({ ...params, pmd_zscore: pmd });
      setResult(analysis);

      // Step 3: Basis forecast (async, non-blocking)
      const avgBasis = analysis.summary.avg_basis;
      const ndviMean = analysis.top_risk.reduce(
        (s, r) => s + (r.ndvi_zscore ?? 0), 0,
      ) / Math.max(analysis.top_risk.length, 1);

      runForecast(params.crop, avgBasis + analysis.futures_px, analysis.futures_px, ndviMean)
        .then(setForecast)
        .catch(() => setForecast(null));

    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const TABS: { id: Tab; label: string }[] = [
    { id: "map",      label: "🗺  BRI Map" },
    { id: "table",    label: "📊 Risk Table" },
    { id: "forecast", label: "📈 Forecast" },
    { id: "kalshi",   label: "🎲 Kalshi" },
    { id: "export",   label: "📤 Export" },
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar onRun={handleRun} loading={loading} />

      {/* Main panel */}
      <main className="flex-1 flex flex-col overflow-hidden">

        {/* Top bar */}
        <header className="shrink-0 border-b border-border px-6 py-3 flex items-center gap-4">
          <div>
            <span className="font-display text-amber text-lg leading-none">CropBasis</span>
            <span className="ml-3 text-[0.65rem] text-muted uppercase tracking-widest">
              Regional Commodity Basis Risk Intelligence
            </span>
          </div>
          {loading && (
            <div className="ml-auto flex items-center gap-2 text-xs text-muted">
              <span className="animate-spin">⟳</span> Fetching data…
            </div>
          )}
        </header>

        {/* Error */}
        {error && (
          <div className="shrink-0 mx-6 mt-4 px-4 py-3 bg-red/10 border border-red/30 rounded-md text-red text-xs">
            ⚠ {error}
          </div>
        )}

        {result ? (
          <>
            {/* Metric row */}
            <div className="shrink-0 grid grid-cols-6 gap-3 px-6 pt-4">
              <MetricCard label="Avg BRI Score"     value={result.summary.avg_bri.toFixed(3)} />
              <MetricCard label="Severe CRDs"       value={String(result.summary.n_severe)} />
              <MetricCard label="High CRDs"         value={String(result.summary.n_high)} />
              <MetricCard label={`${crop} Futures`} value={`${result.futures_px.toFixed(1)}¢`} sub="¢/bu front-month" />
              <MetricCard label="Stressed Districts" value={String(result.summary.n_stressed)} sub="NDVI anomaly" />
              <MetricCard label="Kalshi PMD"        value={`${kalshi?.pmd_zscore?.toFixed(2) ?? "—"}σ`} sub="0 = no divergence" />
            </div>

            {/* Tabs */}
            <div className="shrink-0 flex gap-1 px-6 pt-4 border-b border-border">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2 text-xs rounded-t border-t border-l border-r transition-colors ${
                    tab === t.id
                      ? "border-border bg-surface text-amber font-semibold"
                      : "border-transparent text-muted hover:text-text"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-auto px-6 py-5">
              {tab === "map" && (
                <div className="h-full min-h-[500px]">
                  <BRIMap result={result} />
                </div>
              )}
              {tab === "table" && <RiskTable result={result} />}
              {tab === "forecast" && (
                forecast
                  ? <ForecastChart result={forecast} crop={crop} />
                  : <Placeholder text="Fitting ARIMAX model… check back in a moment or re-run." />
              )}
              {tab === "kalshi" && (
                kalshi
                  ? <KalshiPanel result={kalshi} crop={crop} />
                  : <Placeholder text="No Kalshi data available for this crop/period." />
              )}
              {tab === "export" && (
                <ExportPanel result={result} forecast={forecast} crop={crop} />
              )}
            </div>
          </>
        ) : (
          <Landing />
        )}
      </main>
    </div>
  );
}

function Placeholder({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center h-64 text-muted text-xs">{text}</div>
  );
}

function Landing() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-6">
      <div className="text-6xl">🌽</div>
      <div>
        <h2 className="font-display text-3xl text-amber mb-2">CropBasis</h2>
        <p className="text-muted text-sm max-w-md">
          Configure your crop, date, and cash price source in the sidebar,
          then click <span className="text-amber font-semibold">▶ Run Analysis</span>.
        </p>
      </div>
      <div className="bg-surface border border-border rounded-lg px-8 py-6 text-left font-mono text-xs text-muted max-w-lg w-full leading-7">
        <div className="text-amber mb-2">── Pipeline ──────────────────────────────</div>
        Sentinel-2 L2A  (Planetary Computer STAC)<br />
        &nbsp;&nbsp;└─▶ NDVI z-score vs 5-yr same-week baseline<br />
        <br />
        CME Futures  via yfinance  (ZC=F / ZS=F / ZW=F)<br />
        &nbsp;&nbsp;└─▶ front-month settlement + 2-yr weekly history<br />
        <br />
        Cash prices  (NASS QuickStats API  or  CSV upload)<br />
        &nbsp;&nbsp;└─▶ basis = cash − futures  per CRD<br />
        <br />
        Kalshi  prediction markets  (no auth required)<br />
        &nbsp;&nbsp;└─▶ PMD = |implied − WASDE| / σ_hist<br />
        <br />
        ARIMAX(1,0,1)(1,0,1)₅₂ + NDVI lag-2 exog<br />
        &nbsp;&nbsp;└─▶ 4-wk forecast + 80% PI<br />
        <br />
        BRI = 0.50×NDVI + 0.35×basis + 0.15×PMD<br />
        &nbsp;&nbsp;└─▶ Choropleth · Table · Forecast · Export
      </div>
    </div>
  );
}
