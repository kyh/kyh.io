import { text } from "tui";
import type { Frame, Rect } from "tui";

import { renderHedron } from "../lib/hedron.ts";
import { color, tone } from "../lib/theme.ts";
import { drawPanel } from "./panel.ts";

export const drawTelemetry = (frame: Frame, rect: Rect) => {
  const inner = drawPanel(frame, rect, { bottomTitle: "⟲ SPIN", title: "GYROSCOPE" });

  for (const row of renderHedron(inner.columns, inner.rows, frame.time)) {
    for (const span of row.spans) {
      text(
        frame,
        inner.x + span.x,
        inner.y + row.y,
        span.text,
        tone(span.color ?? color.bg),
        inner,
      );
    }
  }
};
