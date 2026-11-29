import { hairlineWidth } from "nativewind/theme";

const channel = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export const darkMode = "class";
export const content = [
  "./app/**/*.{js,ts,tsx}",
  "./components/**/*.{js,ts,tsx}",
  "./screens/**/*.{js,ts,tsx}",
  "./hooks/**/*.{js,ts,tsx}",
];
export const presets = [require("nativewind/preset")];
export const theme = {
  extend: {
    colors: {
      canvas: channel("canvas"),
      surface: channel("surface"),
      subtle: channel("subtle"),
      track: channel("track"),
      ink: {
        DEFAULT: channel("ink"),
        muted: channel("ink-muted"),
        faint: channel("ink-faint"),
      },
      line: {
        DEFAULT: "rgb(var(--ink) / 0.08)",
        strong: "rgb(var(--ink) / 0.14)",
      },
      accent: {
        DEFAULT: channel("accent"),
        soft: channel("accent-soft"),
      },
      destructive: channel("destructive"),
    },
    borderRadius: {
      xl: "calc(var(--radius) + 4px)",
      lg: "var(--radius)",
      md: "calc(var(--radius) - 2px)",
      sm: "calc(var(--radius) - 4px)",
    },
    borderWidth: {
      hairline: hairlineWidth(),
    },
  },
};
export const plugins = [];
