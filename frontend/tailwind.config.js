/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#14171F",
        paper: "#F5F6F8",
        surface: "#FFFFFF",
        muted: "#5B6472",
        hairline: "#E4E6EB",
        accent: {
          DEFAULT: "#1F5F5B",
          light: "#DCEAE8",
          dark: "#123F3C",
        },
        gold: {
          DEFAULT: "#B8862B",
          light: "#F5EBD6",
        },
        danger: {
          DEFAULT: "#B4423B",
          light: "#F5DFDD",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
      borderRadius: {
        card: "8px",
      },
    },
  },
  plugins: [],
};
