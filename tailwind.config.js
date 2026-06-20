/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        brand: {
          50: "#FFF5EC",
          100: "#FFE8D4",
          200: "#FFD0A8",
          300: "#FFB475",
          400: "#FF9342",
          500: "#FF6B35",
          600: "#F2521A",
          700: "#CC3F10",
          800: "#A33212",
          900: "#832A14",
        },
        accent: {
          500: "#F7931E",
          600: "#E8830F",
        },
        cream: {
          50: "#FFFBF5",
          100: "#FFF5E8",
          200: "#FFEAD1",
        },
        forest: {
          500: "#2D5016",
          600: "#234011",
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', "Georgia", "serif"],
        sans: ['"Noto Sans SC"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04)",
        hover: "0 4px 12px rgba(255,107,53,0.15), 0 2px 4px rgba(0,0,0,0.06)",
      },
      borderRadius: {
        xl: "10px",
        "2xl": "14px",
      },
    },
  },
  plugins: [],
};
