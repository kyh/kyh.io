import { text } from "tui";
import type { Frame, Rect } from "tui";

import { color, panelBorder, tone } from "../lib/theme.ts";

interface PanelOptions {
  title?: string;
  bottomTitle?: string;
  active?: boolean;
  padding?: number;
}

const rule = (
  left: string,
  right: string,
  width: number,
  label: string | undefined,
  align: "left" | "right",
) => {
  const fill = Math.max(0, width - 2);

  if (label === undefined || label.length + 2 > fill) {
    return `${left}${panelBorder.horizontal.repeat(fill)}${right}`;
  }

  const rest = panelBorder.horizontal.repeat(fill - label.length - 1);

  const middle =
    align === "left"
      ? `${panelBorder.horizontal}${label}${rest}`
      : `${rest}${label}${panelBorder.horizontal}`;

  return `${left}${middle}${right}`;
};

const label = (value: string | undefined) =>
  value === undefined || value === "" ? undefined : ` ${value} `;

/** Draws a framed panel with titles in its top and bottom rules, and returns the rect inside. */
export const drawPanel = (frame: Frame, rect: Rect, options: PanelOptions = {}) => {
  const { title, bottomTitle, active = false, padding = 1 } = options;
  const style = tone(active ? color.borderActive : color.border);
  const bottom = rect.y + rect.rows - 1;
  const right = rect.x + rect.columns - 1;

  text(
    frame,
    rect.x,
    rect.y,
    rule(panelBorder.topLeft, panelBorder.topRight, rect.columns, label(title), "left"),
    style,
  );

  for (let y = rect.y + 1; y < bottom; y += 1) {
    text(frame, rect.x, y, panelBorder.vertical, style);
    text(frame, right, y, panelBorder.vertical, style);
  }

  text(
    frame,
    rect.x,
    bottom,
    rule(
      panelBorder.bottomLeft,
      panelBorder.bottomRight,
      rect.columns,
      label(bottomTitle),
      "right",
    ),
    style,
  );

  return {
    columns: Math.max(0, rect.columns - 2 - padding * 2),
    rows: Math.max(0, rect.rows - 2),
    x: rect.x + 1 + padding,
    y: rect.y + 1,
  } satisfies Rect;
};
