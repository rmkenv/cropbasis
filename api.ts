import type {
  AnalyzeParams,
  AnalyzeResult,
  ForecastResult,
  KalshiResult,
  Crop,
} from "@/types";

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

export async function runAnalysis(params: AnalyzeParams): Promise<AnalyzeResult> {
  const form = new FormData();
  form.append("crop",            params.crop);
  form.append("end_date",        params.end_date);
  form.append("ndvi_threshold",  String(params.ndvi_threshold));
  form.append("pmd_zscore",      String(params.pmd_zscore ?? 0));
  if (params.state_filter)  form.append("state_filter",  params.state_filter);
  if (params.nass_api_key)  form.append("nass_api_key",  params.nass_api_key);
  if (params.cash_csv)      form.append("cash_csv",      params.cash_csv);

  const res = await fetch(`${BASE}/api/analyze`, { method: "POST", body: form });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error: string }).error);
  }
  return res.json();
}

export async function runForecast(
  crop: Crop,
  cash_price: number,
  futures_px: number,
  ndvi_zscore_mean: number,
): Promise<ForecastResult> {
  const res = await fetch(`${BASE}/api/forecast`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ crop, cash_price, futures_px, ndvi_zscore_mean }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error: string }).error);
  }
  return res.json();
}

export async function fetchKalshi(crop: Crop): Promise<KalshiResult> {
  const res = await fetch(`${BASE}/api/kalshi?crop=${crop}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error: string }).error);
  }
  return res.json();
}
