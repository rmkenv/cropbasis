export type Crop = "Corn" | "Soybeans" | "Wheat";

export interface AnalyzeParams {
  crop: Crop;
  end_date: string;
  ndvi_threshold: number;
  state_filter?: string;
  nass_api_key?: string;
  pmd_zscore?: number;
  cash_csv?: File | null;
}

export interface CRDFeature {
  type: "Feature";
  geometry: GeoJSON.Geometry;
  properties: {
    crd_id: string;
    crd_name: string;
    state: string;
    ndvi_zscore: number;
    ndvi_current: number;
    ndvi_baseline: number;
    ndvi_stress_flag: boolean;
    cash_price: number;
    futures_price: number;
    basis: number;
    basis_pct: number;
    ndvi_component: number;
    basis_component: number;
    pmd_component: number;
    bri: number;
    risk_label: "Low" | "Moderate" | "High" | "Severe";
    bri_color: string;
    n_crop_pixels: number;   // CDL-confirmed crop pixels used in NDVI calculation
  };
}

export interface AnalyzeResult {
  geojson: GeoJSON.FeatureCollection;
  top_risk: CRDFeature["properties"][];
  futures_px: number;
  summary: {
    avg_bri: number;
    n_severe: number;
    n_high: number;
    n_stressed: number;
    avg_basis: number;
    n_crds: number;
  };
}

export interface ForecastRow {
  date: string;
  forecast: number;
  lower_80: number;
  upper_80: number;
}

export interface ForecastResult {
  forecast_df: ForecastRow[];
  current_basis: number;
  forecast_4wk: number;
  forecast_bias: number;
  model_aic: number;
  exog_used: boolean;
}

export interface KalshiMarket {
  title: string;
  yes_mid: number | null;
  threshold: number | null;
  ticker: string;
  close_time: string;
}

export interface KalshiResult {
  kalshi_implied_yield: number | null;
  wasde_yield: number;
  pmd_zscore: number;
  n_markets: number;
  market_summaries: KalshiMarket[];
}
