import { text, wrap } from "tui";
import type { Frame, Rect } from "tui";

import { callsign, name, profile } from "../data/content.ts";
import { color, tone } from "../lib/theme.ts";
import { drawPanel } from "./panel.ts";

/** Rows the identity panel takes around its bio. */
export const IDENTITY_CHROME = 7 + callsign.length;

export const drawIdentity = (frame: Frame, rect: Rect, hero: string) => {
  const inner = drawPanel(frame, rect, { title: "IDENTITY" });
  let y = inner.y + 1;

  for (const line of callsign) {
    text(frame, inner.x, y, line, tone(color.accent), inner);
    y += 1;
  }

  y += 1;
  text(frame, inner.x, y, name.toUpperCase(), tone(color.text, { bold: true }), inner);
  text(frame, inner.x, y + 1, profile.role, tone(color.dim), inner);
  y += 3;

  for (const line of wrap(hero, inner.columns)) {
    text(frame, inner.x, y, line, tone(color.faint), inner);
    y += 1;
  }
};
