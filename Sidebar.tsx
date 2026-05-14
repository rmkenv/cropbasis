"use client";

import { useState } from "react";
import { clsx } from "clsx";
import type { Crop, AnalyzeParams } from "@/types";

interface Props {
  onRun: (params: AnalyzeParams, pmdCallback: (crop: Crop) => void) => void;
  loading: boolean;
}

const CROPS: Crop[] = ["Corn", "Soybeans", "Wheat"];

export default function Sidebar({ onRun, loading }: Props) {
  const [crop, setCrop]               = useState<Crop>("Corn");
  const [endDate, setEndDate]         = useState(today());
  const [threshold, setThreshold]     = useState(-1.5);
  const [stateFilter, setStateFilter] = useState("");
  const [nassKey, setNassKey]         = useState("");
  const [cashFile, setCashFile]       = useState<File | null>(null);
  const [cashSource, setCashSource]   = useState<"nass" | "csv">("nass");

  function handleRun() {
    onRun(
      {
        crop,
        end_date:       endDate,
        ndvi_threshold: threshold,
        state_filter:   stateFilter || undefined,
        nass_api_key:   cashSource === "nass" ? nassKey : undefined,
        cash_csv:       cashSource === "csv"  ? cashFile : null,
      },
      // pmdCallback — caller fetches Kalshi, then re-runs with pmd_zscore
      () => {},
    );
  }

  return (
    <aside className="w-72 shrink-0 bg-surface border-r border-border flex flex-col overflow-y-auto">
      <div className="px-5 py-5 flex flex-col gap-5">

        {/* Header */}
        <div>
          <div className="font-display text-3xl text-amber leading-tight">🌽 CropBasis</div>
          <div className="text-[0.65rem] text-muted uppercase tracking-widest mt-0.5">
            Basis Risk Intelligence
          </div>
        </div>

        <hr className="border-border" />

        {/* Crop */}
        <Section label="Crop">
          <div className="flex gap-1">
            {CROPS.map((c) => (
              <button
                key={c}
                onClick={() => setCrop(c)}
                className={clsx(
                  "flex-1 text-xs py-1.5 rounded border transition-colors",
                  crop === c
                    ? "bg-amber text-canvas border-amber font-semibold"
                    : "border-border text-muted hover:border-amber/50 hover:text-text",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </Section>

        {/* Date */}
        <Section label="Analysis Date">
          <input
            type="date"
            value={endDate}
            max={today()}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-canvas border border-border rounded px-3 py-1.5 text-xs text-text focus:outline-none focus:border-amber/60"
          />
        </Section>

        {/* NDVI threshold */}
        <Section label={`NDVI Stress Threshold: ${threshold.toFixed(1)}σ`}>
          <input
            type="range"
            min={-3} max={0} step={0.1}
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="w-full accent-amber"
          />
          <div className="flex justify-between text-[0.6rem] text-muted mt-0.5">
            <span>−3σ (strict)</span><span>0σ (loose)</span>
          </div>
        </Section>

        <hr className="border-border" />

        {/* Cash price source */}
        <Section label="Cash Price Source">
          <div className="flex gap-1 mb-2">
            {(["nass", "csv"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setCashSource(s)}
                className={clsx(
                  "flex-1 text-xs py-1.5 rounded border transition-colors",
                  cashSource === s
                    ? "bg-amber text-canvas border-amber font-semibold"
                    : "border-border text-muted hover:border-amber/50 hover:text-text",
                )}
              >
                {s === "nass" ? "NASS API" : "Upload CSV"}
              </button>
            ))}
          </div>

          {cashSource === "nass" ? (
            <input
              type="password"
              placeholder="NASS QuickStats API key"
              value={nassKey}
              onChange={(e) => setNassKey(e.target.value)}
              className="w-full bg-canvas border border-border rounded px-3 py-1.5 text-xs text-text placeholder:text-muted focus:outline-none focus:border-amber/60"
            />
          ) : (
            <label className="flex flex-col gap-1 cursor-pointer">
              <div className={clsx(
                "border border-dashed rounded px-3 py-2 text-xs text-center transition-colors",
                cashFile ? "border-amber/50 text-amber" : "border-border text-muted hover:border-amber/40",
              )}>
                {cashFile ? cashFile.name : "crd_id, cash_price  (¢/bu)"}
              </div>
              <input
                type="file" accept=".csv" className="hidden"
                onChange={(e) => setCashFile(e.target.files?.[0] ?? null)}
              />
            </label>
          )}
        </Section>

        <hr className="border-border" />

        {/* State filter */}
        <Section label="State Filter (optional)">
          <input
            type="text"
            placeholder="e.g. IA,IL,IN"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="w-full bg-canvas border border-border rounded px-3 py-1.5 text-xs text-text placeholder:text-muted focus:outline-none focus:border-amber/60"
          />
          <p className="text-[0.6rem] text-muted mt-0.5">Blank = default crop states</p>
        </Section>

        {/* Run */}
        <button
          onClick={handleRun}
          disabled={loading}
          className={clsx(
            "w-full py-2.5 rounded text-sm font-semibold transition-colors",
            loading
              ? "bg-amber/40 text-canvas/60 cursor-not-allowed"
              : "bg-amber text-canvas hover:bg-amber-light",
          )}
        >
          {loading ? "Running…" : "▶ Run Analysis"}
        </button>

        <hr className="border-border" />

        {/* Legend */}
        <Section label="BRI Risk Legend">
          {[
            { label: "Severe",   color: "#f85149" },
            { label: "High",     color: "#f0883e" },
            { label: "Moderate", color: "#d29922" },
            { label: "Low",      color: "#3fb950" },
          ].map(({ label, color }) => (
            <div key={label} className="flex items-center gap-2 text-xs text-muted">
              <div className="w-3 h-3 rounded-sm shrink-0" style={{ background: color }} />
              {label}
            </div>
          ))}
        </Section>

        <div className="text-[0.58rem] text-muted/60 leading-relaxed">
          Data: Sentinel-2 via Planetary Computer · CME via yfinance ·
          USDA NASS · Kalshi prediction markets
        </div>
      </div>
    </aside>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[0.62rem] text-muted uppercase tracking-widest">{label}</label>
      {children}
    </div>
  );
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}
