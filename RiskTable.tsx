"use client";

import { useState } from "react";
import { clsx } from "clsx";
import type { AnalyzeResult } from "@/types";
import { RISK_COLORS } from "@/lib/colors";

interface Props {
  result: AnalyzeResult;
}

type SortKey = "bri" | "ndvi_zscore" | "basis" | "pmd_component" | "n_crop_pixels";

export default function RiskTable({ result }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("bri");
  const [asc, setAsc]         = useState(false);

  const rows = [...result.top_risk].sort((a, b) => {
    const va = (a as Record<string, number>)[sortKey] ?? 0;
    const vb = (b as Record<string, number>)[sortKey] ?? 0;
    return asc ? va - vb : vb - va;
  });

  function toggleSort(key: SortKey) {
    if (sortKey === key) setAsc(!asc);
    else { setSortKey(key); setAsc(false); }
  }

  const Th = ({ k, label, title }: { k: SortKey; label: string; title?: string }) => (
    <th
      onClick={() => toggleSort(k)}
      title={title}
      className="px-3 py-2 text-left text-[0.62rem] text-muted uppercase tracking-wider cursor-pointer hover:text-amber select-none whitespace-nowrap"
    >
      {label}{sortKey === k ? (asc ? " ↑" : " ↓") : ""}
    </th>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs text-muted uppercase tracking-widest">Top 10 Highest-Risk Districts</h3>
        <p className="text-[0.62rem] text-muted">
          CDL Pixels = number of USDA Cropland Data Layer–confirmed crop pixels used in NDVI calculation.
          Low values (&lt;50) indicate sparse crop coverage in that district window.
        </p>
      </div>

      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="px-3 py-2 text-left text-[0.62rem] text-muted uppercase tracking-wider">District</th>
              <th className="px-3 py-2 text-left text-[0.62rem] text-muted uppercase tracking-wider">State</th>
              <Th k="ndvi_zscore"    label="NDVI Z"     title="NDVI z-score vs 5-yr same-week baseline, restricted to CDL crop pixels" />
              <Th k="n_crop_pixels"  label="CDL Pixels" title="Number of CDL-confirmed crop pixels included in NDVI calculation. Low = sparse coverage." />
              <Th k="basis"          label="Basis ¢"    title="Cash price minus futures price (¢/bu)" />
              <Th k="pmd_component"  label="PMD"        title="Kalshi prediction market divergence component [0–1]" />
              <Th k="bri"            label="BRI"        title="Basis Risk Index: 0.50×NDVI + 0.35×basis + 0.15×PMD" />
              <th className="px-3 py-2 text-left text-[0.62rem] text-muted uppercase tracking-wider">Risk</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const pixelCount = (r as unknown as Record<string, number>).n_crop_pixels ?? 0;
              const pixelWarning = pixelCount > 0 && pixelCount < 50;

              return (
                <tr
                  key={r.crd_id}
                  className={clsx(
                    "border-b border-border/40 hover:bg-surface/80 transition-colors",
                    i % 2 === 0 ? "bg-canvas" : "bg-surface/30",
                  )}
                >
                  <td className="px-3 py-2 text-text">{r.crd_name}</td>
                  <td className="px-3 py-2 text-muted">{r.state}</td>
                  <td className={clsx("px-3 py-2 tabular-nums", r.ndvi_zscore < -1.5 ? "text-red" : "text-text")}>
                    {r.ndvi_zscore?.toFixed(3)}
                  </td>
                  {/* CDL crop pixel count — low counts are flagged in amber as low-confidence */}
                  <td className={clsx("px-3 py-2 tabular-nums", pixelWarning ? "text-yellow" : "text-text")}>
                    {pixelCount > 0 ? pixelCount.toLocaleString() : "—"}
                    {pixelWarning && (
                      <span className="ml-1 text-yellow" title="Fewer than 50 CDL crop pixels — NDVI may be less representative">⚠</span>
                    )}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-text">{r.basis?.toFixed(1)}</td>
                  <td className="px-3 py-2 tabular-nums text-text">{r.pmd_component?.toFixed(3)}</td>
                  <td className="px-3 py-2 tabular-nums font-semibold text-amber">{r.bri?.toFixed(4)}</td>
                  <td className="px-3 py-2">
                    <span
                      className="px-2 py-0.5 rounded text-[0.65rem] font-semibold"
                      style={{
                        color:           RISK_COLORS[r.risk_label] ?? "#c9d1d9",
                        backgroundColor: (RISK_COLORS[r.risk_label] ?? "#c9d1d9") + "22",
                      }}
                    >
                      {r.risk_label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
