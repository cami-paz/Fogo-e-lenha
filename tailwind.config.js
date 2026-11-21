/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Instrument Sans Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        stone: { 50: "#F5F6F7", 100: "#ECEEEF", 200: "#DFE2E4", 300: "#C7CCD0", 400: "#9AA1A7", 500: "#6F777E", 600: "#4E555B", 700: "#363B40", 800: "#24282C", 900: "#181B1E", 950: "#0F1113" },
        orange: { 50: "#FFF3EE", 100: "#FDE4DA", 200: "#FBC9B6", 300: "#F7A68A", 400: "#F07C57", 500: "#E8502A", 600: "#CF4220", 700: "#A93519", 800: "#862D18", 900: "#6B2716" },
      },
      keyframes: { pop: { "0%": { transform: "translateY(8px)", opacity: 0 }, "100%": { transform: "none", opacity: 1 } }, ring: { "0%,100%": { boxShadow: "0 0 0 0 rgba(16,185,129,.45)" }, "50%": { boxShadow: "0 0 0 8px rgba(16,185,129,0)" } } },
      animation: { pop: "pop .2s ease-out", ring: "ring 1.6s ease-in-out infinite" },
    },
  },
  plugins: [],
};
