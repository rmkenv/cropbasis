import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas:  "#0d1117",
        surface: "#161b22",
        border:  "#30363d",
        muted:   "#8b949e",
        text:    "#c9d1d9",
        amber:   "#f0b429",
        "amber-light": "#ffc94a",
        green:   "#3fb950",
        red:     "#f85149",
        orange:  "#f0883e",
        yellow:  "#d29922",
      },
      fontFamily: {
        mono:    ["IBM Plex Mono", "monospace"],
        display: ["DM Serif Display", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
