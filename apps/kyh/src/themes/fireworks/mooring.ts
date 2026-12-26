import type { Fix } from "./windows.ts";
import { FUSE } from "./paint-ground.ts";
import { areTold, fixFrom, isBeyond, isJoined, paneOf, pullOf, seamOf } from "./windows.ts";

const NEAR = 76;
const REST_MS = 170;
const ARRIVES_MS = 700;
const GLIDE_MS = 240;

interface Point {
  x: number;
  y: number;
}

interface Glide {
  at: number;
  from: Point;
  to: Point;
}

interface Room {
  availHeight: number;
  availLeft?: number;
  availTop?: number;
  availWidth: number;
}

const edgesOf = ({ availHeight, availLeft = 0, availTop = 0, availWidth }: Room) => ({
  bottom: availTop + availHeight,
  left: availLeft,
  right: availLeft + availWidth,
  top: availTop,
});

/**
 * Keeps the match window beside the page. It glides up against the page's
 * edge when it opens, and again whenever it's left to rest close by, so that
 * the two ends of the fuse meet; pulled further off it's let be. It can be
 * carried by its page as well as by its bar.
 */
export const createMooring = (view: Window, pageFix: () => Fix | null) => {
  let own: Fix | null = null;
  let glide: Glide | null = null;
  let arriving = true;
  let placed = "";
  let rested: number | null = null;
  let met = false;
  let held: { cursor: Point; window: Point } | null = null;

  const panes = () => ({ match: paneOf(view, own), page: paneOf(window, pageFix()) });
  const isTold = () => areTold(window, view);

  const crossing = () => {
    const { match, page } = panes();

    return isTold() ? Math.min(innerWidth, seamOf(page, match, FUSE).x) : innerWidth;
  };

  const pull = () => {
    const { match, page } = panes();

    return pullOf(page, match, FUSE, edgesOf(view.screen));
  };

  const isMet = () => {
    met = !isTold() || isJoined(pull(), met);

    return met;
  };

  const isOutOfReach = () => {
    const { match, page } = panes();

    return isTold() && isBeyond(match, seamOf(page, match, FUSE), edgesOf(view.screen));
  };

  const slide = ({ at, from, to }: Glide, now: number) => {
    const share = Math.min(1, (now - at) / (arriving ? ARRIVES_MS : GLIDE_MS));
    const eased = 1 - (1 - share) ** 3;

    view.moveTo(
      Math.round(from.x + (to.x - from.x) * eased),
      Math.round(from.y + (to.y - from.y) * eased),
    );

    if (share === 1) {
      glide = null;
      arriving = false;
    }
  };

  const setOff = (now: number) => {
    const { x, y } = pull();
    const far = Math.hypot(x, y);

    if (far > 1 && (arriving || far <= NEAR)) {
      const from = { x: view.screenX, y: view.screenY };
      glide = { at: now, from, to: { x: from.x + x, y: from.y + y } };
    }
  };

  const step = (now: number) => {
    if (held || !isTold()) {
      return;
    }

    if (glide) {
      slide(glide, now);

      return;
    }

    const place = [view.screenX, view.screenY, screenX, screenY, innerWidth, innerHeight].join(",");

    if (place !== placed) {
      placed = place;
      rested = now;
    } else if (rested !== null && now - rested > REST_MS) {
      rested = null;
      setOff(now);
    }
  };

  const take = ({ screenX: x, screenY: y }: PointerEvent) => {
    glide = null;
    held = { cursor: { x, y }, window: { x: view.screenX, y: view.screenY } };
  };

  const carry = (event: PointerEvent) => {
    if (event.isTrusted) {
      own = fixFrom(view, event) ?? own;
    }

    if (held) {
      const { cursor, window: from } = held;
      view.moveTo(from.x + event.screenX - cursor.x, from.y + event.screenY - cursor.y);
    }
  };

  const letGo = () => {
    held = null;
  };

  return {
    carry,
    crossing,
    isMet,
    isOutOfReach,
    isTold,
    letGo,
    panes,
    step,
    take,
  };
};
