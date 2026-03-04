import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        bg: "#00141A",
        panel: "#002B36",
        accent: "#B58900",
        text: "#EEE8D5",
        muted: "#93A1A1"
      },
      boxShadow: {
        glow: "0 0 16px rgba(181, 137, 0, 0.35)"
      },
      fontFamily: {
        pixel: ["'Press Start 2P'", "monospace"],
        body: ["'Space Mono'", "monospace"]
      }
    }
  },
  plugins: []
};

export default config;
