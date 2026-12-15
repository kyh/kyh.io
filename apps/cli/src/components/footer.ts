import { text, truncate } from "tui";
import type { Frame, Rect } from "tui";

import { color, panelBorder, tone } from "../lib/theme.ts";

export interface KeyHint {
  keys: string;
  label: string;
}

const SEP = 3;
const GAP = 2;

const hintWidth = (k: KeyHint) => k.keys.length + k.label.length + 3;

export const drawFooter = (
  frame: Frame,
  rect: Rect,
  keys: KeyHint[],
  target: string | undefined,
  width: number,
) => {
  const y = rect.y + 1;

  text(frame, rect.x, rect.y, panelBorder.horizontal.repeat(rect.columns), tone(color.border));

  let x = rect.x + 1;

  for (const [i, k] of keys.entries()) {
    if (i > 0) {
      x = text(frame, x, y, " ".repeat(SEP), tone(color.ghost));
    }

    x = text(frame, x, y, "[", tone(color.faint));
    x = text(frame, x, y, k.keys, tone(color.accent));
    x = text(frame, x, y, "]", tone(color.faint));
    x = text(frame, x, y, ` ${k.label}`, tone(color.dim));
  }

  const keysWidth =
    keys.reduce((sum, k) => sum + hintWidth(k), 0) + SEP * Math.max(0, keys.length - 1);

  const targetBudget = width - 4 - keysWidth - GAP;

  if (target === undefined || target === "" || targetBudget < 16) {
    return;
  }

  const label = truncate(`TARGET ▸ ${target}`, targetBudget);

  text(frame, rect.x + rect.columns - 1 - label.length, y, label, tone(color.accentDim));
};
