import { text } from "tui";
import type { Frame, Rect, StyleInput } from "tui";

import { profile } from "../data/content.ts";
import { renderWaves } from "../lib/ascii.ts";
import { color, tone } from "../lib/theme.ts";
import { drawPanel } from "./panel.ts";

const LABEL_WIDTH = 10;

/** Rows the status panel takes. */
export const STATUS_HEIGHT = 11;

export const drawStatusPanel = (
  frame: Frame,
  rect: Rect,
  status: { uptime: string; entries: number; online: boolean },
) => {
  const inner = drawPanel(frame, rect, { title: "STATUS" });
  const linkColor = status.online ? color.accent : color.dim;

  const readouts: [string, [string, StyleInput][]][] = [
    ["UPTIME", [[status.uptime, tone(color.text)]]],
    ["LOCATION", [[profile.location, tone(color.dim)]]],
    ["CHANNEL", [[profile.channel, tone(color.dim)]]],
    ["ENTRIES", [[`${status.entries} INDEXED`, tone(color.dim)]]],
    [
      "LINK",
      [
        [status.online ? "● " : "○ ", tone(linkColor)],
        [status.online ? "SECURE" : "OFFLINE", tone(linkColor, { bold: true })],
      ],
    ],
  ];

  for (const [i, [label, parts]] of readouts.entries()) {
    const y = inner.y + 1 + i;
    let x = text(frame, inner.x, y, label.padEnd(LABEL_WIDTH), tone(color.faint), inner);

    for (const [value, style] of parts) {
      x = text(frame, x, y, value, style, inner);
    }
  }

  const signalY = inner.y + 2 + readouts.length;
  const wavesWidth = Math.max(0, inner.columns - LABEL_WIDTH);

  text(frame, inner.x, signalY, "SIGNAL".padEnd(LABEL_WIDTH), tone(color.faint), inner);

  for (const [i, line] of renderWaves(wavesWidth, 2, frame.time).entries()) {
    text(frame, inner.x + LABEL_WIDTH, signalY + i, line, tone(color.accentDim), inner);
  }
};
