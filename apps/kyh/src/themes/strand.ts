import { KNOTS_PER_BULB, KNOTS_PER_SPAN, knotsOf, SPAN, SPANS, tiltOf } from "./lights.ts";

/** A point of the wire, where it is and where it was a step ago; held still while pinned. */
export interface Knot {
  x: number;
  y: number;
  px: number;
  py: number;
  pinned: boolean;
  /** Its length of wire back to the knot before it, and along the wire from the first knot. */
  rest: number;
  arc: number;
}

/** A hook the wire hangs on, and whether the wire's been pulled off it. */
export interface Hook {
  knot: number;
  x: number;
  y: number;
  loose: boolean;
}

/** A bulb on its knot, swinging: its angle (degrees) and how fast that's changing. */
export interface Swing {
  knot: number;
  angle: number;
  spin: number;
  /** Where its knot was across, a step ago. */
  last: number;
}

interface Grab {
  knot: number;
  /** Where the pointer went down, and how far from its knot. */
  x: number;
  y: number;
  dx: number;
  dy: number;
  moved: boolean;
  bulb: number | null;
}

interface Settle {
  hook: Hook;
  x: number;
  y: number;
  /** 0 to 1, along its way back. */
  t: number;
}

export interface Strand {
  knots: Knot[];
  hooks: Hook[];
  swings: Swing[];
  grab: Grab | null;
  settle: Settle | null;
  /** Hooks still to be pulled off, nearest first, as a long pull strips the wire. */
  strip: Hook[] | null;
  /** The loose hook the pointer's over, which the wire will go back on. */
  target: Hook | null;
  /** When the next hook can come loose, ms. */
  next: number;
  /** Where it all lands: the bottom of the screen. */
  floor: number;
  /** How far across can be reached: what's on screen. */
  width: number;
  reduced: boolean;
}

const GRAVITY = 1600;
const TAUT = 0.994;
export const STEP_MS = 1000 / 120;
const STEP = STEP_MS / 1000;
const ITERATIONS = 12;
const STIFF = 0.05;
const GAP = 14;
const NEAR_HOOK = 32;
const PULL_DOWN = 35;
const STRETCH = 46;
const STRIP_DOWN = 80;
const STRIP_EVERY = 84;
const LOOSEN_EVERY = 110;
const SETTLE_STEPS = 35;
const MOVED = 4;
const LIFT = 4;
const EDGE = 5;

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const HANG = 32;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export const createStrand = ({
  floor,
  width,
  reduced,
  spans = SPANS,
}: {
  floor: number;
  width: number;
  reduced: boolean;
  spans?: number;
}) => {
  let arc = 0;

  const knots = knotsOf(spans).map(({ x, y }, index, points) => {
    const before = points[index - 1];
    const rest = before ? Math.hypot(x - before.x, y - before.y) * TAUT : 0;
    arc += rest;

    return { arc, pinned: index % KNOTS_PER_SPAN === 0, px: x, py: y, rest, x, y } satisfies Knot;
  });

  const hooks = Array.from({ length: spans + 1 }, (_, index) => {
    const knot = knots[index * KNOTS_PER_SPAN];

    return {
      knot: index * KNOTS_PER_SPAN,
      loose: false,
      x: knot?.x ?? 0,
      y: knot?.y ?? 0,
    } satisfies Hook;
  });

  const swings = Array.from({ length: (knots.length - 1) / KNOTS_PER_BULB }, (_, index) => {
    const knot = index * KNOTS_PER_BULB + 1;

    return { angle: tiltOf(knots, knot), knot, last: knots[knot]?.x ?? 0, spin: 0 } satisfies Swing;
  });

  const strand: Strand = {
    floor,
    grab: null,
    hooks,
    knots,
    next: 0,
    reduced,
    settle: null,
    strip: null,
    swings,
    target: null,
    width,
  };

  return strand;
};

const pin = (knot: Knot, x: number, y: number) => {
  knot.pinned = true;
  knot.x = x;
  knot.px = x;
  knot.y = y;
  knot.py = y;
};

const constrain = (a: Knot, b: Knot, length: number, stiffness = 1) => {
  const free = Number(!a.pinned) + Number(!b.pinned);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);

  if (free === 0 || distance < 1e-5 || (stiffness < 1 && distance >= length)) {
    return;
  }

  const share = (stiffness * (distance - length)) / (distance * free);

  if (!a.pinned) {
    a.x += dx * share;
    a.y += dy * share;
  }

  if (!b.pinned) {
    b.x -= dx * share;
    b.y -= dy * share;
  }
};

/** How many hooks the wire's off. */
export const looseCount = (strand: Strand) => strand.hooks.filter(({ loose }) => loose).length;

/** Whether it's still moving under a hand or on its own way back to a hook. */
export const isBusy = (strand: Strand) =>
  strand.grab !== null || strand.settle !== null || strand.strip !== null;

const removable = (strand: Strand, hook: Hook) => hook.x > 0 && hook.x + SPAN <= strand.width;

export const loosen = (strand: Strand, hook: Hook) => {
  const knot = strand.knots[hook.knot];

  if (!knot || hook.loose) {
    return;
  }

  hook.loose = true;
  knot.pinned = false;
  knot.py = knot.y - 1;
};

const strip = (strand: Strand, from: number) => {
  const left = strand.hooks.filter((hook) => !hook.loose && removable(strand, hook));
  left.sort((a, b) => Math.abs(a.knot - from) - Math.abs(b.knot - from));
  strand.strip = left.length > 0 ? left : null;
  strand.next = 0;
};

/** Takes hold of the wire nearest a point, or the bulb asked for; false when there's no free wire there. */
export const grab = (strand: Strand, x: number, y: number, bulb: number | null = null) => {
  if (strand.grab !== null || strand.settle !== null) {
    return false;
  }

  const held = bulb === null ? nearestKnot(strand, x, y) : (strand.swings[bulb]?.knot ?? null);
  const knot = held === null ? undefined : strand.knots[held];

  if (held === null || !knot || knot.pinned) {
    return false;
  }

  strand.grab = { bulb, dx: knot.x - x, dy: knot.y - y, knot: held, moved: false, x, y };
  pin(knot, knot.x, knot.y);
  strand.next = 0;

  return true;
};

const nearestKnot = (strand: Strand, x: number, y: number) => {
  let nearest: number | null = null;
  let best = Infinity;

  for (const [index, knot] of strand.knots.entries()) {
    const distance = Math.hypot(x - knot.x, y - knot.y);

    if (!knot.pinned && distance < best) {
      best = distance;
      nearest = index;
    }
  }

  return nearest;
};

/** Pulls the held wire to a point: far enough down, a hook beside it gives; near a loose hook, it goes to it. */
export const drag = (strand: Strand, x: number, y: number, now: number) => {
  const held = strand.grab;
  const knot = held ? strand.knots[held.knot] : undefined;

  if (!held || !knot) {
    return;
  }

  held.moved ||= Math.hypot(x - held.x, y - held.y) > MOVED;

  if (!held.moved) {
    return;
  }

  strand.target =
    strand.hooks.find((hook) => hook.loose && Math.hypot(x - hook.x, y - hook.y) < NEAR_HOOK) ??
    null;

  const pulledDown = y - held.y > PULL_DOWN && held.y < strand.floor * 0.52;
  const anyLeft = strand.hooks.some((hook) => !hook.loose && removable(strand, hook));

  if (strand.target === null && strand.strip === null && pulledDown && anyLeft) {
    if (y > strand.floor * 0.62 && y - held.y > STRIP_DOWN) {
      strip(strand, held.knot);
    } else if (now > strand.next) {
      loosenStretched(strand, held.knot, x, y, now);
    }
  }

  const { target } = strand;

  pin(
    knot,
    target ? target.x : clamp(x + held.dx, EDGE, strand.width - EDGE),
    target ? target.y : clamp(y + held.dy, LIFT, strand.floor),
  );
};

const loosenStretched = (strand: Strand, from: number, x: number, y: number, now: number) => {
  const held = strand.knots[from];
  const before = strand.hooks.findLast((hook) => !hook.loose && hook.knot < from);
  const after = strand.hooks.find((hook) => !hook.loose && hook.knot > from);
  let most = STRETCH;
  let give: Hook | undefined;

  for (const hook of [before, after]) {
    const knot = hook ? strand.knots[hook.knot] : undefined;

    if (hook && knot && held && removable(strand, hook)) {
      const stretch = Math.hypot(x - hook.x, y - hook.y) - Math.abs(held.arc - knot.arc);

      if (stretch > most) {
        most = stretch;
        give = hook;
      }
    }
  }

  if (give) {
    loosen(strand, give);
    strand.next = now + LOOSEN_EVERY;
  }
};

/** Lets go: onto the loose hook it's over, or to fall; a bulb let go of without moving was tapped, and swings. */
export const release = (strand: Strand) => {
  const held = strand.grab;
  const knot = held ? strand.knots[held.knot] : undefined;

  if (!held || !knot) {
    return { tapped: null };
  }

  knot.pinned = false;
  strand.grab = null;

  const { target } = strand;
  strand.target = null;

  if (held.moved && target) {
    const hookKnot = strand.knots[target.knot];

    if (hookKnot) {
      strand.settle = { hook: target, t: strand.reduced ? 1 : 0, x: hookKnot.x, y: hookKnot.y };
    }
  }

  if (!held.moved) {
    knot.px -= strand.reduced ? 0 : 2.2;
  }

  return { tapped: held.moved ? null : (held.bulb ?? Math.floor(held.knot / KNOTS_PER_BULB)) };
};

const settleStep = (strand: Strand) => {
  const { settle } = strand;
  const knot = settle ? strand.knots[settle.hook.knot] : undefined;

  if (!settle || !knot) {
    return;
  }

  settle.t = Math.min(1, settle.t + 1 / SETTLE_STEPS);
  const eased = settle.t * settle.t * (3 - 2 * settle.t);
  pin(knot, lerp(settle.x, settle.hook.x, eased), lerp(settle.y, settle.hook.y, eased));

  if (settle.t >= 1) {
    settle.hook.loose = false;
    strand.settle = null;
  }
};

const stripStep = (strand: Strand, now: number) => {
  const next = strand.strip?.shift();

  if (next && now >= strand.next) {
    loosen(strand, next);
    strand.next = now + (strand.reduced ? 0 : STRIP_EVERY);
  } else if (next) {
    strand.strip?.unshift(next);
  }

  if (strand.strip?.length === 0) {
    strand.strip = null;
  }
};

const keepApart = (strand: Strand) => {
  const bulbs = strand.swings
    .map(({ knot }) => strand.knots[knot])
    .filter((knot) => knot !== undefined);

  bulbs.sort((a, b) => a.x - b.x);

  for (const [index, knot] of bulbs.entries()) {
    for (let other = index + 1; other < bulbs.length; other += 1) {
      const next = bulbs[other];

      if (!next || next.x - knot.x >= GAP) {
        break;
      }

      constrain(knot, next, GAP, 0.88);
    }
  }
};

const landOn = (strand: Strand, iteration: number) => {
  for (const [index, knot] of strand.knots.entries()) {
    if (!knot.pinned) {
      const ground = strand.floor - 1.5 * (1 + Math.sin(index * 2.1));

      if (knot.y > ground) {
        if (iteration === 0) {
          const falling = knot.y - knot.py;
          knot.py = ground + clamp(falling * 0.19, 0, 2);
          knot.px = lerp(knot.px, knot.x, 0.34);
        }

        knot.y = ground;
      }

      knot.y = Math.max(LIFT, knot.y);
    }
  }
};

const swingStep = (strand: Strand) => {
  for (const swing of strand.swings) {
    const knot = strand.knots[swing.knot];

    if (knot) {
      const lying = knot.y > strand.floor - 5;

      const goal = lying
        ? Math.sin(swing.knot * 3.8) * 70
        : clamp(tiltOf(strand.knots, swing.knot), -HANG, HANG);

      swing.spin =
        (swing.spin + (goal - swing.angle) * 0.09 + (knot.x - swing.last) * 1.9) *
        (strand.reduced ? 0.45 : 0.88);
      swing.angle = clamp(swing.angle + swing.spin, -110, 110);
      swing.last = knot.x;
    }
  }
};

/** One step of the wire's life: falling, held to its length, landing, its bulbs swinging. */
export const step = (strand: Strand, now: number) => {
  const damping = strand.reduced ? 0.8 : 0.982;
  const { knots } = strand;

  for (const knot of knots) {
    if (!knot.pinned) {
      const vx = (knot.x - knot.px) * damping;
      const vy = (knot.y - knot.py) * damping;
      knot.px = knot.x;
      knot.py = knot.y;
      knot.x += vx;
      knot.y += vy + GRAVITY * STEP * STEP;
    }
  }

  for (let iteration = 0; iteration < ITERATIONS; iteration += 1) {
    for (let index = 1; index < knots.length; index += 1) {
      const at = iteration % 2 === 1 ? knots.length - index : index;
      const a = knots[at - 1];
      const b = knots[at];

      if (a && b) {
        constrain(a, b, b.rest);
      }
    }

    for (let index = 2; index < knots.length; index += 1) {
      const a = knots[index - 2];
      const b = knots[index - 1];
      const c = knots[index];

      if (a && b && c) {
        constrain(a, c, b.rest + c.rest, STIFF);
      }
    }

    if (iteration % 4 === 1) {
      keepApart(strand);
    }

    landOn(strand, iteration);
  }

  if (strand.strip) {
    stripStep(strand, now);
  }

  settleStep(strand);
  swingStep(strand);
};
