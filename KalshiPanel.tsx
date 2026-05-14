"use client";

import type { KalshiResult } from "@/types";

interface Props {
  result: KalshiResult;
  crop: string;
}

export default function KalshiPanel({ result, crop }: Props) {
  const { kalshi_implied_yield, wasde_yield, pmd_zscore, n_markets, market_summaries } = result;

  const pmdColor = pmd_zscore >= 1.5 ? "#f85149" : pmd_zscore >= 0.5 ? "#f0883e" : "#3fb950";

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-xs text-muted uppercase tracking-widest">Kalshi Prediction Market Signal — {crop}</h3>

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Markets Found",      value: String(n_markets) },
          { label: "PMD Z-Score",        value: pmd_zscore.toFixed(2) + "σ",
            sub: "≥1.5σ = significant" },
          { label: "Kalshi Implied Yield",
            value: kalshi_implied_yield != null ? `${kalshi_implied_yield.toFixed(1)} bu/ac` : "—" },
          { label: "WASDE Consensus",    value: `${wasde_yield.toFixed(1)} bu/ac`,
            sub: "Dec 2024 baseline" },
        ].map(({ label, value, sub }) => (
          <div key={label} className="bg-surface border border-border rounded-md px-4 py-3">
            <div className="text-[0.62rem] text-muted uppercase tracking-widest">{label}</div>
            <div className="text-xl font-semibold text-amber">{value}</div>
            {sub && <div className="text-[0.65rem] text-muted mt-0.5">{sub}</div>}
          </div>
        ))}
      </div>

      {/* PMD gauge bar */}
      <div className="bg-surface border border-border rounded-md px-4 py-3 flex flex-col gap-1.5">
        <div className="flex justify-between text-[0.65rem] text-muted">
          <span>Prediction Market Divergence</span>
          <span style={{ color: pmdColor }}>{pmd_zscore.toFixed(3)}σ</span>
        </div>
        <div className="h-2 bg-border rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width:      `${Math.min(pmd_zscore / 3, 1) * 100}%`,
              background: pmdColor,
            }}
          />
        </div>
        <div className="flex justify-between text-[0.58rem] text-muted/60">
          <span>No divergence</span><span>1.5σ threshold</span><span>3σ extreme</span>
        </div>
      </div>

      {/* Market table */}
      {market_summaries.length > 0 ? (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-surface">
                {["Market Title", "Yes Mid %", "Yield Threshold", "Ticker", "Closes"].map((h) => (
                  <th key={h} className="px-3 py-2 text-left text-[0.62rem] text-muted uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {market_summaries.map((m, i) => (
                <tr key={i} className="border-b border-border/40 hover:bg-surface/80">
                  <td className="px-3 py-2 text-text max-w-[220px] truncate" title={m.title}>{m.title}</td>
                  <td className="px-3 py-2 tabular-nums text-amber">
                    {m.yes_mid != null ? `${m.yes_mid}%` : "—"}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-text">
                    {m.threshold != null ? `${m.threshold} bu/ac` : "—"}
                  </td>
                  <td className="px-3 py-2 text-muted font-mono">{m.ticker}</td>
                  <td className="px-3 py-2 text-muted">{m.close_time ? new Date(m.close_time).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-md px-4 py-6 text-center text-muted text-xs">
          No open Kalshi yield markets found for {crop}. This is normal in the off-season.
          <br />The PMD component is set to 0 in the BRI calculation.
        </div>
      )}
    </div>
  );
}
