/** What a browser window says of itself: where it is on screen, and its page inside its frame. */
export type View = Pick<
  Window,
  "innerHeight" | "innerWidth" | "outerHeight" | "outerWidth" | "screenX" | "screenY"
>;

/** Where a window's page starts on screen, in screen pixels, and how many of them one of its own is. */
export interface Pane {
  left: number;
  top: number;
  zoom: number;
  width: number;
  height: number;
}

/** What a pointer event tells of its page's place on screen, exactly: a browser's bars and side panels go unreported otherwise. */
export interface Fix {
  key: string;
  left: number;
  top: number;
}

const SAME = 10;
const BARE = 14;
const REACH = 10;
const MEETS = 9;
const PARTS = 13;
const TALLEST_BARS = 380;

const keyOf = (view: View) =>
  [view.innerWidth, view.innerHeight, view.outerWidth, view.outerHeight].join(",");

const zoomOf = ({ innerWidth, outerWidth }: View) => {
  const ratio = outerWidth / Math.max(1, innerWidth);

  return Math.abs(outerWidth - innerWidth) <= 24 || ratio > 2.5 || ratio < 0.5 ? 1 : ratio;
};

/** Reads a window's place from a pointer event in it, for `paneOf` to go by until the window changes shape. */
export const fixFrom = (
  view: View,
  event: Pick<PointerEvent, "clientX" | "clientY" | "screenX" | "screenY">,
) => {
  const zoom = zoomOf(view);
  const left = event.screenX - event.clientX * zoom - view.screenX;
  const top = event.screenY - event.clientY * zoom - view.screenY;
  const likely = top >= 0 && top < TALLEST_BARS && left >= 0 && left < view.outerWidth;

  return likely ? ({ key: keyOf(view), left, top } satisfies Fix) : null;
};

/** Where a window's page is on screen: as a pointer last told it, else guessed from its frame, its bars all on top. */
export const paneOf = (view: View, fix: Fix | null = null) => {
  const zoom = zoomOf(view);
  const side = Math.max(0, (view.outerWidth - view.innerWidth * zoom) / 2);
  const bars = Math.max(0, view.outerHeight - view.innerHeight * zoom - side);
  const known = fix?.key === keyOf(view) ? fix : null;

  return {
    height: view.innerHeight * zoom,
    left: view.screenX + (known?.left ?? side),
    top: view.screenY + (known?.top ?? bars),
    width: view.innerWidth * zoom,
    zoom,
  } satisfies Pane;
};

/** A place in one window's page, in another's. */
export const across = (from: Pane, to: Pane, x: number, y: number) => ({
  x: (from.left + x * from.zoom - to.left) / to.zoom,
  y: (from.top + y * from.zoom - to.top) / to.zoom,
});

/** Whether the browser tells windows apart at all: some hide where they are, reporting every one at the same corner. */
export const areTold = (one: View, other: View) => {
  const same =
    Math.abs(one.screenX - other.screenX) < SAME && Math.abs(one.screenY - other.screenY) < SAME;

  const bare =
    one.outerHeight - one.innerHeight < BARE && other.outerHeight - other.innerHeight < BARE;

  return !same && !bare;
};

/** Where the match window's left edge falls on the page, and how far its fuse is above (-) or below the page's. */
export const seamOf = (page: Pane, match: Pane, fuse: number) => {
  const { x } = across(match, page, 0, 0);

  const lift = match.top + match.height - fuse * match.zoom;

  return { off: lift - (page.top + page.height - fuse * page.zoom), x };
};

/** Whether the match window is where it's pulled to, so that the two fuses are one. Once they've met it takes a little more to part them. */
export const isJoined = ({ x, y }: { x: number; y: number }, met: boolean) =>
  Math.max(Math.abs(x), Math.abs(y)) <= (met ? PARTS : MEETS);

/** The step on screen that brings the match window's fuse to the page's: up against its edge, or over it where the screen has no room beside it. */
export const pullOf = (
  page: Pane,
  match: Pane,
  fuse: number,
  screen: { left: number; right: number },
) => {
  const beside = page.left + page.width;
  const furthest = screen.right - match.width;
  const left = Math.max(screen.left, Math.min(beside, furthest));

  return { x: left - match.left, y: -seamOf(page, match, fuse).off };
};

/** Whether the page's fuse is off the top or bottom of the screen, where no browser lets the match window follow it. */
export const isBeyond = (
  match: Pane,
  { off }: { off: number },
  screen: { bottom: number; top: number },
) => {
  const top = match.top - off;

  return top < screen.top - REACH || top + match.height > screen.bottom + REACH;
};
