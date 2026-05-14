"use client";

import { useEffect, useRef } from "react";
import type { AnalyzeResult } from "@/types";

interface Props {
  result: AnalyzeResult;
}

// Leaflet is loaded client-side only (no SSR)
export default function BRIMap({ result }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<unknown>(null);

  useEffect(() => {
    if (!containerRef.current || typeof window === "undefined") return;

    // Dynamically import Leaflet to avoid SSR issues
    import("leaflet").then((L) => {
      // Destroy existing map instance before re-init
      if (mapRef.current) {
        (mapRef.current as { remove: () => void }).remove();
        mapRef.current = null;
      }

      // @ts-expect-error Leaflet icon default path fix
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current!, {
        center:  [41.0, -95.0],
        zoom:    5,
        zoomControl: true,
      });

      // Dark tile layer
      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        { maxZoom: 19 },
      ).addTo(map);

      // Choropleth GeoJSON layer
      L.geoJSON(result.geojson as GeoJSON.FeatureCollection, {
        style: (feature) => ({
          fillColor:   feature?.properties?.bri_color ?? "#555",
          fillOpacity: 0.75,
          color:       "#30363d",
          weight:      0.8,
        }),
        onEachFeature: (feature, layer) => {
          const p = feature.properties;
          layer.bindPopup(`
            <div style="font-family:'IBM Plex Mono',monospace;font-size:0.72rem;line-height:1.6;min-width:180px">
              <div style="font-size:0.8rem;font-weight:600;color:#f0b429;margin-bottom:4px">
                ${p.crd_name}
              </div>
              <div>State: ${p.state}</div>
              <div>BRI Score: <b>${p.bri?.toFixed(3)}</b></div>
              <div>Risk: <b style="color:${p.bri_color}">${p.risk_label}</b></div>
              <hr style="border-color:#30363d;margin:4px 0"/>
              <div>NDVI Z-Score: ${p.ndvi_zscore?.toFixed(3)}</div>
              <div>Basis: ${p.basis?.toFixed(1)}¢/bu</div>
              <div>Cash: ${p.cash_price?.toFixed(1)}¢/bu</div>
              <div>Futures: ${p.futures_price?.toFixed(1)}¢/bu</div>
            </div>
          `);
          layer.on("mouseover", () => (layer as L.Path).setStyle({ fillOpacity: 0.95, weight: 1.5 }));
          layer.on("mouseout",  () => (layer as L.Path).setStyle({ fillOpacity: 0.75, weight: 0.8 }));
        },
      }).addTo(map);

      // Fit map to CRD bounds
      try {
        const coords: [number, number][] = [];
        (result.geojson.features as GeoJSON.Feature[]).forEach((f) => {
          const geom = f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon;
          const rings = geom.type === "Polygon"
            ? geom.coordinates
            : geom.coordinates.flat();
          (rings as number[][][]).flat().forEach(([lng, lat]) => coords.push([lat, lng]));
        });
        if (coords.length) map.fitBounds(L.latLngBounds(coords), { padding: [20, 20] });
      } catch {
        // ignore bound-fit errors
      }

      mapRef.current = map;
    });

    return () => {
      if (mapRef.current) {
        (mapRef.current as { remove: () => void }).remove();
        mapRef.current = null;
      }
    };
  }, [result]);

  return (
    <div ref={containerRef} className="w-full h-full rounded-lg overflow-hidden" />
  );
}
