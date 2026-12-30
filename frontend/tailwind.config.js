/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        polkadot: {
          pink: "#E6007A",
          purple: "#6D3AEE",
          dark: "#1A1A2E",
          darker: "#0F0F1A",
          card: "#16213E",
          border: "#2A2A4A",
        },
      },
      backgroundImage: {
        "gradient-polkadot": "linear-gradient(135deg, #E6007A 0%, #6D3AEE 100%)",
      },
    },
  },
  plugins: [],
};
