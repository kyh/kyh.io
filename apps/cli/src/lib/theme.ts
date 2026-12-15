import type { Color, StyleInput } from "tui";

export const color = {
  accent: "#5EEAD4",
  accentDim: "#2F6F63",
  bg: "#000000",
  black: "#000000",
  border: "#2E2E2E",
  borderActive: "#3F6F66",
  dim: "#7A7A7A",
  faint: "#4A4A4A",
  ghost: "#2A2A2A",
  text: "#E6E6E6",
} as const;

export const panelBorder = {
  bottomLeft: "└",
  bottomRight: "┘",
  horizontal: "─",
  topLeft: "┌",
  topRight: "┐",
  vertical: "│",
} as const;

/** A style on the dashboard's black background. */
export const tone = (fg: Color, extra: StyleInput = {}) =>
  ({ bg: color.bg, fg, ...extra }) satisfies StyleInput;

/** A style on the highlighted row's accent background. */
export const picked = (fg: Color = color.black, extra: StyleInput = {}) =>
  ({ bg: color.accent, fg, ...extra }) satisfies StyleInput;
