export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eff8ff",
          100: "#dff1ff",
          200: "#bfe3ff",
          300: "#9fd6ff",
          400: "#7fc8ff",
          500: "#5fbaff", // primary light blue
          600: "#3aa6ff",
          700: "#1e90ff",
          800: "#0c6ed4",
          900: "#0a4f96",
        },
      },
      boxShadow: {
        soft: "0 10px 25px -10px rgba(30, 144, 255, 0.25)",
      },
      borderRadius: {
        "2xl": "1.25rem",
      },
    },
  },
  plugins: [],
};
