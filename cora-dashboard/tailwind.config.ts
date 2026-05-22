import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        cora: {
          primary: "#00B894",
          background: "#0D2E2E",
          surface: "#FFFFFF",
          card: "#F8FAFA",
          textPrimary: "#1A1A2E",
          textSecondary: "#6B7280",
          warning: "#F59E0B",
          error: "#EF4444",
          success: "#00B894"
        }
      }
    }
  },
  plugins: []
};

export default config;

