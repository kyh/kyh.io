import { spawn } from "node:child_process";
import { platform } from "node:os";

import { truncate } from "tui";

const opener = (url: string) => {
  const os = platform();

  if (os === "darwin") {
    return { args: [url], command: "open" };
  }

  if (os === "win32") {
    return { args: ["/c", "start", "", url], command: "cmd" };
  }

  return { args: [url], command: "xdg-open" };
};

export const openUrl = (url: string) => {
  const { command, args } = opener(url);

  spawn(command, args, { detached: true, stdio: "ignore" }).unref();
};

export const hostFromUrl = (url: string) => {
  try {
    if (url.startsWith("mailto:")) {
      return url.slice("mailto:".length);
    }

    return new URL(url).host.replace(/^www\./u, "");
  } catch {
    return url;
  }
};

export const pad = (text: string, width: number) =>
  width <= 0 ? "" : truncate(text, width).padEnd(width);

const pad2 = (n: number) => n.toString().padStart(2, "0");

export const formatUptime = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
};

export const formatClock = (date: Date) =>
  `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
