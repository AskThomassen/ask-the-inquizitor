import type { Config } from "tailwindcss";

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: token("bg"),
        surface: token("surface"),
        ink: token("ink"),
        muted: token("muted"),
        line: token("line"),
        accent: token("accent"),
        good: token("good"),
        bad: token("bad"),
        "on-bg": token("on-bg"),
        "on-bg-muted": token("on-bg-muted"),
      },
      fontFamily: {
        display: "var(--font-display)",
        body: "var(--font-body)",
        hand: "var(--font-hand)",
      },
    },
  },
  plugins: [],
};
export default config;
