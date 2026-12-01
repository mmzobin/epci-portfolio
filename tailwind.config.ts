import type { Config } from "tailwindcss";
import { COURT, COURT_DARK, COURT_SOFT, INK, LIME, LINE, MIST, PORCELAIN } from "./lib/brand";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Dark "Immersive black" theme. The values live in lib/brand so that the
      // utility classes and the inline styles an SVG or a gradient needs cannot
      // drift into two slightly different brand colours — which is exactly what
      // had happened to the lime and the mint.
      colors: {
        court: COURT,
        "court-dark": COURT_DARK,
        "court-soft": COURT_SOFT,
        limeball: LIME,
        ink: INK,
        mist: MIST,
        porcelain: PORCELAIN,
        line: LINE
      },
      boxShadow: {
        premium: "0 24px 60px rgba(0, 0, 0, 0.45)",
        "premium-sm": "0 14px 34px rgba(0, 0, 0, 0.38)"
      },
      borderRadius: {
        xl: "0.875rem"
      }
    }
  },
  plugins: []
};

export default config;
