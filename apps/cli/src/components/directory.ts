import { paint, text, truncate } from "tui";
import type { Frame, Rect } from "tui";

import type { Item } from "../data/content.ts";
import { color, picked, tone } from "../lib/theme.ts";
import { hostFromUrl, pad } from "../lib/utils.ts";
import { drawPanel } from "./panel.ts";

export interface Section {
  label: string;
  items: Item[];
}

type DisplayRow =
  | { kind: "header"; label: string }
  | { kind: "spacer"; label: string }
  | { kind: "item"; item: Item; index: number };

const MARKER = 2;
const IDX = 3;
const GUT1 = 1;
const GUT2 = 2;
const CHROME_ROWS = 3;

const columns = (innerWidth: number) => {
  const showHost = innerWidth > 60;
  const host = showHost ? Math.min(20, Math.max(12, Math.floor(innerWidth * 0.24))) : 0;
  const fixed = MARKER + IDX + GUT1 + (showHost ? GUT2 + host : 0);
  const avail = Math.max(0, innerWidth - fixed);
  const name = Math.min(avail, Math.min(22, Math.max(12, Math.floor(avail * 0.42))));
  const desc = Math.max(0, avail - name);

  return { desc, host, name, showHost };
};

type Cols = ReturnType<typeof columns>;

const drawItem = (
  frame: Frame,
  rect: Rect,
  y: number,
  row: { item: Item; index: number },
  selected: boolean,
  col: Cols,
) => {
  const { item, index } = row;

  const style = (fg: (typeof color)[keyof typeof color], bold = false) =>
    selected ? picked(fg, { bold }) : tone(fg, { bold });

  if (selected) {
    paint(frame, { columns: rect.columns, rows: 1, x: rect.x, y }, picked());
  }

  let { x } = rect;

  x = text(frame, x, y, selected ? "▶ " : "  ", style(selected ? color.black : color.ghost), rect);
  x = text(
    frame,
    x,
    y,
    `${String(index + 1).padStart(2, "0")} `,
    style(selected ? color.black : color.accentDim, selected),
    rect,
  );
  x = text(
    frame,
    x,
    y,
    pad(item.title, col.name),
    style(selected ? color.black : color.text, selected),
    rect,
  );
  x += GUT1;
  x = text(
    frame,
    x,
    y,
    pad(item.description, col.desc),
    style(selected ? color.black : color.dim),
    rect,
  );

  if (col.showHost) {
    text(
      frame,
      x + GUT2,
      y,
      pad(truncate(hostFromUrl(item.url), col.host), col.host),
      style(selected ? color.accentDim : color.faint),
      rect,
    );
  }
};

const buildRows = (sections: Section[]) => {
  const rows: DisplayRow[] = [];
  let index = 0;

  for (const section of sections) {
    if (rows.length > 0) {
      rows.push({ kind: "spacer", label: section.label });
    }

    rows.push({ kind: "header", label: section.label });

    for (const item of section.items) {
      rows.push({ index, item, kind: "item" });
      index += 1;
    }
  }

  return rows;
};

const windowRows = (rows: DisplayRow[], selectedIndex: number, maxRows: number) => {
  if (rows.length <= maxRows) {
    return { clippedBottom: false, clippedTop: false, rows };
  }

  const selRow = rows.findIndex((r) => r.kind === "item" && r.index === selectedIndex);
  let start = Math.max(0, selRow - Math.floor(maxRows / 2));
  start = Math.min(start, rows.length - maxRows);

  if (start > 0 && rows[start - 1]?.kind === "header" && selRow - start < maxRows - 1) {
    start -= 1;
  }

  return {
    clippedBottom: start + maxRows < rows.length,
    clippedTop: start > 0,
    rows: rows.slice(start, start + maxRows),
  };
};

export const drawDirectory = (
  frame: Frame,
  rect: Rect,
  sections: Section[],
  selectedIndex: number,
) => {
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  const inner = drawPanel(frame, rect, { bottomTitle: `${total} ENTRIES`, title: "DIRECTORY" });
  const col = columns(inner.columns);
  const maxRows = Math.max(1, inner.rows - CHROME_ROWS);

  const { rows, clippedTop, clippedBottom } = windowRows(
    buildRows(sections),
    selectedIndex,
    maxRows,
  );

  const faint = tone(color.faint);
  const ghost = tone(color.ghost);

  let x = inner.x + MARKER;

  x = text(frame, x, inner.y, pad("#", IDX), faint, inner);
  x = text(frame, x, inner.y, pad("NAME", col.name + GUT1), faint, inner);
  x = text(frame, x, inner.y, pad("DESCRIPTION", col.desc), faint, inner);

  if (col.showHost) {
    text(frame, x + GUT2, inner.y, pad("HOST", col.host), faint, inner);
  }

  if (clippedTop) {
    text(frame, inner.x, inner.y + 1, "  ↑ more", ghost, inner);
  }

  for (const [i, row] of rows.entries()) {
    const y = inner.y + 2 + i;

    if (row.kind === "header") {
      const end = text(frame, inner.x, y, `▸ ${row.label} `, tone(color.accentDim), inner);
      text(
        frame,
        end,
        y,
        "─".repeat(Math.max(0, inner.columns - row.label.length - 3)),
        ghost,
        inner,
      );
    } else if (row.kind === "item") {
      drawItem(frame, inner, y, row, row.index === selectedIndex, col);
    }
  }

  if (clippedBottom) {
    text(frame, inner.x, inner.y + inner.rows - 1, "  ↓ more", ghost, inner);
  }
};
