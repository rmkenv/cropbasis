import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CropBasis | Basis Risk Intelligence",
  description:
    "Regional commodity basis risk intelligence — Sentinel-2 NDVI × CME Futures × Kalshi prediction markets",
  openGraph: {
    title: "CropBasis",
    description: "Satellite-driven commodity basis risk by USDA crop reporting district",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-canvas text-text font-mono antialiased">{children}</body>
    </html>
  );
}
