import { STICK } from "./paint-props.ts";

/** How far a match must come out of its box to have struck. */
export const STRIKE = 26;

const HOLD = -0.42;
const FALL = 1500;
const SPRING = 150;
const DAMP = 15;
const TAKE = 0.16;
const GRIP = 16;

interface Point {
  x: number;
  y: number;
}

/** A match: in its box, in a hand, or let go of. Its foot is what's held; its head's where the fire is. */
export interface Match {
  state: "boxed" | "dropped" | "held";
  foot: Point;
  /** Lean from upright, radians. */
  lean: number;
  spin: number;
  vx: number;
  vy: number;
  /** Seconds since it was lit; null while it isn't. */
  lit: number | null;
  /** Whether it came out of its box without striking. It strikes yet, if it's still held once it can. */
  dud: boolean;
  /** How much of its flame there is, 0 to 1. */
  flame: number;
  /** How far it stands out of the box, for a hand near it. */
  peek: number;
  /** Seconds since it was taken or dropped. */
  since: number;
  /** From the hand to the match's foot, as it was taken; it closes up as the match comes into the hand. */
  offset: Point;
}

/** A match in its box, its foot at rest at a point. */
export const createMatch = (rest: Point) => {
  const match: Match = {
    dud: false,
    flame: 0,
    foot: { ...rest },
    lean: 0,
    lit: null,
    offset: { x: 0, y: 0 },
    peek: 0,
    since: 0,
    spin: 0,
    state: "boxed",
    vx: 0,
    vy: 0,
  };

  return match;
};

/** Where a match's head is. */
export const headOf = ({ foot, lean }: Match) => ({
  x: foot.x + Math.sin(lean) * STICK,
  y: foot.y - Math.cos(lean) * STICK,
});

/** From a hand to the foot of the match in it: it's held just under its head, so that the fire is where the hand is. */
export const HELD = {
  x: -Math.sin(HOLD) * (STICK - GRIP),
  y: Math.cos(HOLD) * (STICK - GRIP),
} as const;

/** Where a match is held, just under its head. */
export const gripOf = ({ foot, lean }: Match) => ({
  x: foot.x + Math.sin(lean) * (STICK - GRIP),
  y: foot.y - Math.cos(lean) * (STICK - GRIP),
});

/** Takes a match out of its box, a hand at a point. */
export const take = (match: Match, hand: Point) => {
  match.state = "held";
  match.since = 0;
  match.offset = { x: match.foot.x - hand.x, y: match.foot.y - hand.y };
};

/** Lets a match go. */
export const drop = (match: Match) => {
  match.state = "dropped";
  match.since = 0;
};

/** Puts a match that never left its box back in it. Returns whether it had not. */
export const putBack = (match: Match) => {
  if (match.state !== "held" || match.lit !== null || match.dud) {
    return false;
  }

  match.state = "boxed";
  match.lean = 0;
  match.spin = 0;

  return true;
};

/** Where a hand must be for the head of the match in it to be at a point. */
export const handFor = (head: Point) => ({
  x: head.x - Math.sin(HOLD) * GRIP,
  y: head.y + Math.cos(HOLD) * GRIP,
});

const follow = (match: Match, hand: Point, seconds: number) => {
  const close = Math.exp(-seconds / TAKE);
  const { x, y } = match.foot;
  match.offset.x = HELD.x + (match.offset.x - HELD.x) * close;
  match.offset.y = HELD.y + (match.offset.y - HELD.y) * close;
  match.foot.x = hand.x + match.offset.x;
  match.foot.y = hand.y + match.offset.y;
  match.vx += ((match.foot.x - x) / Math.max(seconds, 0.004) - match.vx) * 0.35;
  match.vy += ((match.foot.y - y) / Math.max(seconds, 0.004) - match.vy) * 0.35;
  const want = HOLD - Math.max(-0.5, Math.min(0.5, match.vx / 1500));
  match.spin += ((want - match.lean) * SPRING - match.spin * DAMP) * seconds;
  match.lean += match.spin * seconds;
};

const fall = (match: Match, seconds: number, floor: number) => {
  match.vy += FALL * seconds;
  match.foot.x += match.vx * seconds * 0.35;
  match.foot.y = Math.min(floor, match.foot.y + match.vy * seconds);
  const flat = match.lean < 0 ? -Math.PI / 2 : Math.PI / 2;

  if (match.foot.y >= floor) {
    match.vy = 0;
    match.vx *= Math.exp(-9 * seconds);
    match.spin += (Math.sign(flat) * 30 - match.spin * 2) * seconds;
    match.lean += match.spin * seconds;

    if (Math.abs(match.lean) >= Math.PI / 2) {
      match.lean = flat;
      match.spin = 0;
    }
  }
};

/** The match a moment on: to its hand if it's held, down to the floor if it's dropped. It strikes as it leaves its box, or if it's `dry` then, as soon as it isn't. Returns whether it has just struck. */
export const stepMatch = (
  match: Match,
  {
    dry,
    floor,
    hand,
    near,
    rest,
    seconds,
  }: {
    dry: boolean;
    seconds: number;
    hand: Point | null;
    rest: Point;
    near: boolean;
    floor: number;
  },
) => {
  const dt = Math.min(seconds, 1 / 30);
  match.since += dt;

  if (match.state === "boxed") {
    match.peek += ((near ? 1 : 0) - match.peek) * Math.min(1, dt * 12);
    match.foot.x = rest.x;
    match.foot.y = rest.y - match.peek * 6;
  } else if (match.state === "held" && hand) {
    follow(match, hand, dt);
  } else if (match.state === "dropped") {
    fall(match, dt, floor);
  }

  if (match.lit !== null) {
    match.lit += dt;
    const out = match.state === "dropped" && match.since > 0.45;
    match.flame += ((out ? 0 : 1) - match.flame) * Math.min(1, dt * (out ? 9 : 7));
  }

  const out = Math.hypot(match.foot.x - rest.x, match.foot.y - rest.y);

  if (match.state !== "held" || match.lit !== null || (out <= STRIKE && !match.dud)) {
    return false;
  }

  if (dry) {
    match.dud = true;

    return false;
  }

  match.dud = false;
  match.lit = 0;

  return true;
};
