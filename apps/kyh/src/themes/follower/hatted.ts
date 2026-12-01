import type { Landing } from "./creature.ts";
import type { Vec3 } from "./solid.ts";
import type { Point } from "./walk.ts";
import { round } from "../art.ts";
import { LANDING_MS, landingAt } from "../perch.ts";
import { toScreen } from "./solid.ts";

/** The homepage hat, and the follower that can wear it: carried near, or worn. */
export interface Hat {
  /** Where it's carried on the screen; null, it isn't. */
  carried: Point | null;
  /** Whether it's seen it carried near, this time. */
  noticed: boolean;
  worn: boolean;
  /** Seconds since it was put on. */
  wornFor: number;
  /** Where it was let go, about where it's worn, to land from. */
  drop: Landing | null;
}

export const createHat = () =>
  ({ carried: null, drop: null, noticed: false, worn: false, wornFor: 0 }) satisfies Hat;

/** Whether it's carried, not worn, within `reach` screen pixels of `head` (on the screen too). */
export const isEyeing = (hat: Hat, head: Point, reach: number) =>
  hat.carried !== null &&
  !hat.worn &&
  Math.hypot(hat.carried.x - head.x, hat.carried.y - head.y) < reach;

export const stepHat = (hat: Hat, seconds: number) => {
  hat.wornFor += seconds;

  if (hat.carried === null) {
    hat.noticed = false;
  }
};

/** The hat put on, landing from `drop`; or taken off (null), which it notices. */
export const wearHat = (hat: Hat, drop: Landing | null) => {
  if (drop) {
    Object.assign(hat, { drop, worn: true, wornFor: 0 });

    return;
  }

  Object.assign(hat, { drop: null, noticed: true, worn: false });
};

/** Its landing on `seat` (its own pixels on the screen) as an SVG transform, from where it was let go; none once it's down. */
export const landedOf = ({ drop, wornFor }: Hat, seat: Point) => {
  const t = wornFor / (LANDING_MS / 1000);

  if (!drop || t >= 1) {
    return "";
  }

  const { left, scale: grown, turn } = landingAt(t, drop.scale - 1, drop.turn);
  const x = round(seat.x + drop.x * left);
  const y = round(seat.y + drop.y * left);

  return `translate(${x} ${y}) rotate(${round(turn)}) scale(${round(grown)}) translate(${-seat.x} ${-seat.y})`;
};

/** How far a hat standing along `up` is tilted on the screen, degrees clockwise. */
export const tiltOf = (up: Vec3) => {
  const { x, y } = toScreen(up);

  return round((Math.atan2(x, -y) * 180) / Math.PI);
};
