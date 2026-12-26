import assert from "node:assert/strict";
import test from "node:test";

import type { View } from "./windows.ts";
import { across, areTold, fixFrom, isBeyond, isJoined, paneOf, pullOf, seamOf } from "./windows.ts";

const FUSE = 13;
const SCREEN = { left: 0, right: 1440 } as const;

const PAGE = {
  innerHeight: 713,
  innerWidth: 1000,
  outerHeight: 800,
  outerWidth: 1000,
  screenX: 40,
  screenY: 40,
} as const satisfies View;

const MATCH = {
  innerHeight: 190,
  innerWidth: 300,
  outerHeight: 224,
  outerWidth: 300,
  screenX: 1064,
  screenY: 600,
} as const satisfies View;

const joined = (page: View, match: View, met = false) =>
  isJoined(pullOf(paneOf(page), paneOf(match), FUSE, SCREEN), met);

const nudged = (match: View, x: number, y: number) => ({
  ...match,
  screenX: match.screenX + x,
  screenY: match.screenY + y,
});

const pulled = (page: View, match: View) => {
  const { x, y } = pullOf(paneOf(page), paneOf(match), FUSE, SCREEN);

  return { ...match, screenX: match.screenX + x, screenY: match.screenY + y };
};

test("a window's page starts below its bars", () => {
  assert.deepEqual(paneOf(PAGE), { height: 713, left: 40, top: 127, width: 1000, zoom: 1 });
});

test("pulled in, the match window sits against the page's edge with its fuse on the page's", () => {
  const match = pulled(PAGE, MATCH);
  const seam = seamOf(paneOf(PAGE), paneOf(match), FUSE);

  assert.deepEqual(seam, { off: 0, x: 1000 });
  assert.ok(joined(PAGE, match));
});

test("with no room beside the page, it lies over the page's own fuse", () => {
  const wide = { ...PAGE, innerWidth: 1440, outerWidth: 1440, screenX: 0 };
  const match = pulled(wide, MATCH);
  const seam = seamOf(paneOf(wide), paneOf(match), FUSE);

  assert.equal(match.screenX, 1140);
  assert.deepEqual(seam, { off: 0, x: 1140 });
  assert.ok(joined(wide, match));
  assert.ok(!joined(wide, nudged(match, -200, 0)));
});

test("the fuses only meet with the match window up against the page, level with it", () => {
  const match = pulled(PAGE, MATCH);

  assert.ok(!joined(PAGE, MATCH));
  assert.ok(!joined(PAGE, nudged(match, 24, 0)));
  assert.ok(!joined(PAGE, nudged(match, 0, -24)));
  assert.ok(!joined(PAGE, nudged(match, -300, 0)));
});

test("once they've met, it takes a little more to part them", () => {
  const match = nudged(pulled(PAGE, MATCH), 11, 0);

  assert.ok(!joined(PAGE, match));
  assert.ok(joined(PAGE, match, true));
});

test("a page hanging off the bottom of the screen can't be reached, and a page on it can", () => {
  const page = paneOf(PAGE);
  const match = paneOf(MATCH);
  const seam = seamOf(page, match, FUSE);

  assert.ok(!isBeyond(match, seam, { bottom: 900, top: 0 }));
  assert.ok(isBeyond(match, seam, { bottom: 600, top: 0 }));
});

test("a page zoomed in still meets it", () => {
  const zoomed = { ...PAGE, innerHeight: 475, innerWidth: 667 };
  const match = pulled(zoomed, MATCH);
  const page = paneOf(zoomed);

  assert.ok(Math.abs(page.zoom - 1.5) < 0.01);
  assert.ok(joined(zoomed, match));

  const corner = across(page, paneOf(match), 667, 0);
  assert.ok(Math.abs(corner.x) < 1);
});

test("a pointer says exactly where a page is, until its window changes shape", () => {
  const docked = { ...PAGE, innerHeight: 400 };
  const fix = fixFrom(docked, { clientX: 10, clientY: 20, screenX: 50, screenY: 147 });

  assert.equal(paneOf(docked, fix).top, 127);
  assert.notEqual(paneOf(docked).top, 127);
  assert.equal(paneOf(PAGE, fix).top, 127);
  assert.equal(fixFrom(PAGE, { clientX: 0, clientY: 0, screenX: -500, screenY: 0 }), null);
});

test("a browser that hides where its windows are is told by them all being in one place", () => {
  assert.ok(areTold(PAGE, MATCH));
  assert.ok(!areTold({ ...PAGE, screenX: 0, screenY: 0 }, { ...MATCH, screenX: 0, screenY: 0 }));
});
