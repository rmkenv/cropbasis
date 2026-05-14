/** Map a BRI score [0,1] to a hex colour green→yellow→red */
export function briToHex(bri: number): string {
  const v = Math.max(0, Math.min(1, bri));
  let r: number, g: number, b = 50;
  if (v <= 0.5) {
    const t = v * 2;
    r = Math.round(t * 255); g = 200;
  } else {
    const t = (v - 0.5) * 2;
    r = 255; g = Math.round((1 - t) * 200);
  }
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export const RISK_COLORS: Record<string, string> = {
  Severe:   "#f85149",
  High:     "#f0883e",
  Moderate: "#d29922",
  Low:      "#3fb950",
};

export const RISK_BG: Record<string, string> = {
  Severe:   "bg-red/10   text-red   border-red/30",
  High:     "bg-orange/10 text-orange border-orange/30",
  Moderate: "bg-yellow/10 text-yellow border-yellow/30",
  Low:      "bg-green/10 text-green border-green/30",
};
