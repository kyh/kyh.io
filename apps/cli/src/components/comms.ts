import { paint, text } from "tui";
import type { Frame, Rect } from "tui";

import type { ContactLink } from "../data/content.ts";
import { color, picked, tone } from "../lib/theme.ts";
import { pad } from "../lib/utils.ts";
import { drawPanel } from "./panel.ts";

const LABEL_WIDTH = 12;

export const drawComms = (
  frame: Frame,
  rect: Rect,
  links: ContactLink[],
  selectedIndex: number,
) => {
  const inner = drawPanel(frame, rect, { bottomTitle: "ENCRYPTED", title: "COMMS // UPLINK" });
  const valueWidth = Math.max(0, inner.columns - LABEL_WIDTH - 2);

  text(
    frame,
    inner.x,
    inner.y + 1,
    "SELECT A CHANNEL TO ESTABLISH CONNECTION",
    tone(color.faint),
    inner,
  );

  for (const [i, link] of links.entries()) {
    const y = inner.y + 3 + i;
    const label = link.label.toUpperCase().padEnd(LABEL_WIDTH);

    if (i === selectedIndex) {
      paint(frame, { columns: inner.columns, rows: 1, x: inner.x, y }, picked());
      let x = text(frame, inner.x, y, "▶ ", picked(), inner);
      x = text(frame, x, y, label, picked(color.black, { bold: true }), inner);
      text(frame, x, y, pad(link.value, valueWidth), picked(), inner);
    } else {
      const x = text(frame, inner.x + 2, y, label, tone(color.accentDim), inner);
      text(frame, x, y, pad(link.value, valueWidth), tone(color.dim), inner);
    }
  }
};
