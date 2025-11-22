import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "*.{js,ts,jsx,tsx,mdx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Custom Velvoro theme colors - Dark Blue & Black
        velvoro: {
          50: "#f8fafc",   // Very light gray-blue
          100: "#f1f5f9",  // Light gray-blue
          200: "#e2e8f0",  // Light blue-gray
          300: "#cbd5e1",  // Medium blue-gray
          400: "#94a3b8",  // Blue-gray
          500: "#1e40af",  // Primary dark blue
          600: "#1d4ed8",  // Bright blue
          700: "#1e3a8a",  // Deep blue
          800: "#1e293b",  // Dark blue-gray
          900: "#0f172a",  // Very dark blue
          950: "#020617",  // Almost black
        },
        // Additional dark theme colors
        dark: {
          50: "#f8fafc",
          100: "#f1f5f9", 
          200: "#e2e8f0",
          300: "#cbd5e1",
          400: "#64748b",
          500: "#475569",
          600: "#334155",
          700: "#1e293b",
          800: "#0f172a",
          900: "#020617",
          950: "#000000",
        },
        // Enhanced theme alert colors
        alert: {
          critical: {
            bg: "#DC2626",
            text: "#FFFFFF",
            border: "#B91C1C",
            hover: "#B91C1C"
          },
          warning: {
            bg: "#3B82F6",
            text: "#FFFFFF", 
            border: "#2563EB",
            hover: "#2563EB"
          },
          info: {
            bg: "#2563EB",
            text: "#FFFFFF",
            border: "#1D4ED8", 
            hover: "#1D4ED8"
          },
          success: {
            bg: "#16A34A",
            text: "#FFFFFF",
            border: "#15803D",
            hover: "#15803D"
          }
        },
        // Enhanced monitoring colors
        monitoring: {
          bg: "#1F2937",
          border: "#374151", 
          text: "#F9FAFB",
          secondary: "#D1D5DB"
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config
