import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // WhatsApp Light Mode Colors
        whatsapp: {
          // Brand colors
          green: "#25D366",
          "green-dark": "#128C7E",
          "green-darker": "#075E54",
          "light-green": "#DCF8C6",
          // Light mode colors
          background: "#EFEAE2",
          "chat-bg": "#EFEAE2",
          white: "#FFFFFF",
          gray: "#252E32",
          "light-gray": "#E9EDEF",
          border: "#DBDBDB",
          // Dark mode colors
          "dark-bg": "#0B141A",
          "dark-card": "#111B21",
          "dark-secondary": "#202C33",
          "dark-tertiary": "#2A3942",
          "dark-hover": "#374045",
          "dark-border": "#202C33",
          "dark-text": "#E9EDEF",
          "dark-secondary-text": "#8696A0",
          "dark-input": "#202C33",
        },
        // Semantic colors mapped to WhatsApp
        background: "rgb(var(--background))",
        foreground: "rgb(var(--foreground))",
        card: {
          DEFAULT: "rgb(var(--card))",
          foreground: "rgb(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "rgb(var(--popover))",
          foreground: "rgb(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "#25D366",
          foreground: "#FFFFFF",
          hover: "#128C7E",
        },
        secondary: {
          DEFAULT: "rgb(var(--secondary))",
          foreground: "rgb(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "rgb(var(--muted))",
          foreground: "rgb(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "rgb(var(--accent))",
          foreground: "rgb(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "#EA0038",
          foreground: "#FFFFFF",
        },
        border: "rgb(var(--border))",
        input: "rgb(var(--input))",
        ring: "#25D366",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};

export default config;
