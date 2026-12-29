import type { LayoutLabels, QuadrantColors } from "./types.ts";
import { getAllLayouts, getDefaultLabels } from "./layouts/registry.ts";

export const DEFAULT_QUADRANT_COLORS: QuadrantColors = {
  bottomLeft: "transparent",
  bottomRight: "transparent",
  topLeft: "transparent",
  topRight: "transparent",
};

export const DEFAULT_LAYOUT_LABELS: LayoutLabels = Object.fromEntries(
  getAllLayouts().map((layout) => [layout.id, getDefaultLabels(layout)]),
);

export const TAG_COLORS = [
  "#3b82f6",
  "#ef4444",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
] as const;

/** The canvas draws with plain colours: it can't read the theme's classes. */
export const CANVAS_COLORS = { onSolid: "#ffffff", remove: "#ef4444" } as const;

export const [DEFAULT_TAG_COLOR] = TAG_COLORS;

export const STORAGE_KEY = "kwadrants-state";
