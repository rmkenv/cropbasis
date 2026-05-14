"use client";

import dynamic from "next/dynamic";
import type { ForecastResult } from "@/types";

// Plotly must be client-only
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

interface Props {
  result: ForecastResult;
  crop: string;
}

export default function ForecastChart({ result, crop }: Props) {
  const { forecast_df, current_basis, forecast_4wk, forecast_bias, model_aic, exog_used } = result;

  const dates    = forecast_df.map((r) => r.date);
  const forecast = forecast_df.map((r) => r.forecast);
  const lo       = forecast_df.map((r) => r.lower_80);
  const hi       = forecast_df.map((r) => r.upper_80);
  const bandX    = [...dates, ...dates.slice().reverse()];
  const bandY    = [...hi,    ...lo.slice().reverse()];

  const modelNote = `ARIMAX(1,0,1)(1,0,1)₅₂${exog_used ? " + NDVI lag-2" : ""}  |  AIC ${model_aic.toFixed(0)}`;
  const direction = forecast_bias > 0 ? "▲" : "▼";
  const biasColor = forecast_bias > 0 ? "#3fb950" : "#f85149";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <h3 className="text-xs text-muted uppercase tracking-widest">{crop} Basis Forecast — 4 Weeks</h3>
        <span className="text-[0.62rem] text-muted">{modelNote}</span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Current Basis",  value: `${current_basis.toFixed(1)}¢` },
          { label: "4-Wk Forecast",  value: `${forecast_4wk.toFixed(1)}¢`,
            sub: <span style={{ color: biasColor }}>{direction} {Math.abs(forecast_bias).toFixed(1)}¢ vs current</span> },
          { label: "Model AIC",      value: model_aic.toFixed(0),
            sub: exog_used ? "NDVI exog active" : "AR-only" },
        ].map(({ label, value, sub }) => (
          <div key={label} className="bg-surface border border-border rounded-md px-4 py-3">
            <div className="text-[0.62rem] text-muted uppercase tracking-widest">{label}</div>
            <div className="text-xl font-semibold text-amber">{value}</div>
            {sub && <div className="text-[0.65rem] text-muted mt-0.5">{sub}</div>}
          </div>
        ))}
      </div>

      <div className="bg-surface border border-border rounded-md overflow-hidden">
        <Plot
          data={[
            // 80% PI band
            {
              x: bandX, y: bandY,
              fill: "toself",
              fillcolor: "rgba(240,180,41,0.10)",
              line: { color: "transparent" },
              name: "80% PI",
              type: "scatter",
              hoverinfo: "skip",
            },
            // Forecast line
            {
              x: dates, y: forecast,
              mode: "lines+markers",
              line: { color: "#f0b429", width: 2.5 },
              marker: { size: 7, color: "#f0b429" },
              name: "Forecast",
              type: "scatter",
            },
          ]}
          layout={{
            paper_bgcolor: "#161b22",
            plot_bgcolor:  "#161b22",
            font:          { color: "#c9d1d9", family: "IBM Plex Mono", size: 11 },
            height:        280,
            margin:        { l: 50, r: 16, t: 16, b: 40 },
            xaxis: { gridcolor: "#30363d", tickfont: { size: 10 }, title: { text: "" } },
            yaxis: { gridcolor: "#30363d", tickfont: { size: 10 }, title: { text: "Basis (¢/bu)", font: { size: 10 } } },
            legend: { bgcolor: "#0d1117", bordercolor: "#30363d", borderwidth: 1 },
            shapes: [
              // Zero line
              { type: "line", x0: dates[0], x1: dates[dates.length - 1],
                y0: 0, y1: 0, line: { color: "#30363d", dash: "dot" } },
              // Current basis reference
              { type: "line", x0: dates[0], x1: dates[dates.length - 1],
                y0: current_basis, y1: current_basis, line: { color: "#8b949e", dash: "dash", width: 1 } },
            ],
          }}
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%" }}
        />
      </div>
    </div>
  );
}
