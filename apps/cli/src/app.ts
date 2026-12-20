import { matchesShortcut, paint, split, wrap } from "tui";
import type { AppOptions, Frame, Key } from "tui";

import packageJson from "../package.json" with { type: "json" };

import { drawComms } from "./components/comms.ts";
import { drawDirectory } from "./components/directory.ts";
import { drawFooter } from "./components/footer.ts";
import type { KeyHint } from "./components/footer.ts";
import { drawHeader } from "./components/header.ts";
import { drawIdentity, IDENTITY_CHROME } from "./components/identity.ts";
import { drawStatusPanel, STATUS_HEIGHT } from "./components/status-panel.ts";
import { drawTelemetry } from "./components/telemetry.ts";
import { contactLinks, heroText, projects, work } from "./data/content.ts";
import { color } from "./lib/theme.ts";
import { formatClock, formatUptime, openUrl } from "./lib/utils.ts";

const LEFT_WIDTH = 40;
const LEFT_MIN_WIDTH = 96;
const LEFT_MIN_HEIGHT = 36;
const GLOBE_MIN_HEIGHT = 7;
const GLOBE_MAX_HEIGHT = 13;
const BAR_HEIGHT = 2;
const PANEL_CHROME = 2;

const allItems = [...projects, ...work];

const sections = [
  { items: projects, label: "PROJECTS" },
  { items: work, label: "EMPLOYMENT" },
];

const directoryKeys: KeyHint[] = [
  { keys: "↑↓ jk", label: "NAV" },
  { keys: "⏎", label: "OPEN" },
  { keys: "C", label: "COMMS" },
  { keys: "Q", label: "QUIT" },
];

const commsKeys: KeyHint[] = [
  { keys: "↑↓", label: "NAV" },
  { keys: "⏎", label: "CONNECT" },
  { keys: "C/ESC", label: "BACK" },
  { keys: "Q", label: "QUIT" },
];

const step = (index: number, length: number, by: 1 | -1) => (index + by + length) % length;

/** The dashboard's view and keys, apart from the terminal, so a test app can drive it. */
export const createApp = ({ quit }: { quit: () => void }) => {
  let selectedIndex = 0;
  let showContact = false;
  let contactIndex = 0;

  const view = (frame: Frame) => {
    const { columns, rows } = frame.rect;
    const showLeft = columns >= LEFT_MIN_WIDTH && rows >= LEFT_MIN_HEIGHT;

    paint(frame, frame.rect, { bg: color.bg });

    const [header, middle, footer] = split({ ...frame.rect, columns: columns - 2, x: 1 }, "rows", [
      BAR_HEIGHT,
      -1,
      BAR_HEIGHT,
    ]);

    if (!header || !middle || !footer) {
      return;
    }

    drawHeader(frame, header, formatClock(new Date()), packageJson.version);

    const panes = showLeft ? split(middle, "columns", [LEFT_WIDTH - 1, -1], 1) : [];
    const [left, mainPane] = panes;
    const main = mainPane ?? middle;

    if (left) {
      const bioLines = wrap(heroText, left.columns - 4).length;

      const globeHeight = Math.min(
        GLOBE_MAX_HEIGHT,
        middle.rows - (IDENTITY_CHROME + bioLines + PANEL_CHROME + STATUS_HEIGHT),
      );

      const showGlobe = globeHeight >= GLOBE_MIN_HEIGHT;

      const panels = split(
        left,
        "rows",
        showGlobe ? [-1, globeHeight + PANEL_CHROME, STATUS_HEIGHT] : [-1, STATUS_HEIGHT],
      );

      const [identity] = panels;
      const globe = showGlobe ? panels[1] : undefined;
      const status = panels.at(-1);

      if (identity) {
        drawIdentity(frame, identity, heroText);
      }

      if (globe) {
        drawTelemetry(frame, globe);
      }

      if (status) {
        drawStatusPanel(frame, status, {
          entries: allItems.length,
          online: true,
          uptime: formatUptime(frame.time),
        });
      }
    }

    if (showContact) {
      drawComms(frame, main, contactLinks, contactIndex);
    } else {
      drawDirectory(frame, main, sections, selectedIndex);
    }

    const target = showContact ? contactLinks[contactIndex]?.url : allItems[selectedIndex]?.url;

    drawFooter(frame, footer, showContact ? commsKeys : directoryKeys, target, columns);
  };

  const keys = (key: Key) => {
    const up = matchesShortcut(key, "up") || matchesShortcut(key, "k");
    const down = matchesShortcut(key, "down") || matchesShortcut(key, "j");

    if (matchesShortcut(key, "q")) {
      quit();
    } else if (showContact) {
      if (up || down) {
        contactIndex = step(contactIndex, contactLinks.length, up ? -1 : 1);
      } else if (matchesShortcut(key, "enter")) {
        const link = contactLinks[contactIndex];

        if (link) {
          openUrl(link.url);
        }
      } else if (matchesShortcut(key, "escape") || matchesShortcut(key, "c")) {
        showContact = false;
        contactIndex = 0;
      } else {
        return false;
      }
    } else if (up || down) {
      selectedIndex = step(selectedIndex, allItems.length, up ? -1 : 1);
    } else if (matchesShortcut(key, "enter")) {
      const item = allItems[selectedIndex];

      if (item) {
        openUrl(item.url);
      }
    } else if (matchesShortcut(key, "c")) {
      showContact = true;
    } else if (matchesShortcut(key, "escape")) {
      quit();
    } else {
      return false;
    }

    return true;
  };

  return { keys, view } satisfies Pick<AppOptions, "keys" | "view">;
};
