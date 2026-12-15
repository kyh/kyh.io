import { text, widthOf } from "tui";
import type { Frame, Rect } from "tui";

import { color, panelBorder, tone } from "../lib/theme.ts";

export const drawHeader = (frame: Frame, rect: Rect, clock: string, version: string) => {
  const { y } = rect;
  let x = rect.x + 1;

  x = text(frame, x, y, "KYH.IO", tone(color.accent, { bold: true }));
  x = text(frame, x, y, " // ", tone(color.faint));
  x = text(frame, x, y, "PERSONAL TERMINAL", tone(color.dim));
  text(frame, x, y, `  v${version}`, tone(color.ghost));

  const status = [
    { style: tone(color.accent), value: "●" },
    { style: tone(color.dim), value: " SYSTEM " },
    { style: tone(color.accent, { bold: true }), value: "ONLINE" },
    { style: tone(color.faint), value: "   " },
    { style: tone(color.text, { bold: true }), value: clock },
  ];

  let right = rect.x + rect.columns - 1 - status.reduce((n, s) => n + widthOf(s.value), 0);

  for (const part of status) {
    right = text(frame, right, y, part.value, part.style);
  }

  text(frame, rect.x, y + 1, panelBorder.horizontal.repeat(rect.columns), tone(color.border));
};
