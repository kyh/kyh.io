import { createRandom } from "#/lib/random.ts";
import { point, round } from "./art.ts";

/** One scallop of the string, wide, in px. */
export const SPAN = 224;

/** How far a scallop dips below its hooks. */
export const SAG = 30;

/** Where the hooks sit, below the top of the page. */
export const HOOK = 6;

/** Bulbs on each scallop. */
export const PER_SPAN = 7;

/** Enough scallops for the widest screen; the rest is clipped. */
export const SPANS = 20;

/** How many colors the bulbs take turns in. */
export const COLORS = 6;

export interface Bulb {
  x: number;
  y: number;
  /** Degrees off hanging straight down, as the wire tips it. */
  tilt: number;
  color: number;
  /** Which of the twinkles it dims with; never its neighbor's. */
  phase: number;
  /** Catches the eye with a starburst of glints, as a few bulbs on a real strand do. */
  glint: boolean;
}

/** Bulbs twinkle in this many groups, each its own layer, so the twinkling is the compositor's work, not the page's. */
export const PHASES = 4;

const along = (t: number) => {
  const y = HOOK + 4 * SAG * t * (1 - t);
  const slope = (4 * SAG * (1 - 2 * t)) / SPAN;

  return { slope, y };
};

/** Points along the wire a bulb's stretch of it is strung through: each bulb hangs from the second. */
export const KNOTS_PER_BULB = 2;

/** And a scallop's: each hook holds every `KNOTS_PER_SPAN`th. */
export const KNOTS_PER_SPAN = PER_SPAN * KNOTS_PER_BULB;

/** The wire as the points it's strung through, hook to hook, the last hook last. */
export const knotsOf = (spans = SPANS) => [
  ...Array.from({ length: spans * KNOTS_PER_SPAN }, (_, index) => {
    const t = (index % KNOTS_PER_SPAN) / KNOTS_PER_SPAN;

    return { x: round(Math.floor(index / KNOTS_PER_SPAN) * SPAN + t * SPAN), y: round(along(t).y) };
  }),
  { x: spans * SPAN, y: HOOK },
];

/** Degrees a bulb hanging from a knot tips, as the wire either side of it leans. */
export const tiltOf = (knots: readonly { x: number; y: number }[], index: number) => {
  const before = knots[index - 1];
  const after = knots[index + 1];

  if (!before || !after) {
    return 0;
  }

  const across = after.x - before.x;
  const lean = Math.atan2((after.y - before.y) * (Math.sign(across) || 1), Math.abs(across));

  return ((lean * 180) / Math.PI) * 0.8;
};

/** The wire: one dipping curve per scallop, hook to hook. */
export const wirePath = (spans = SPANS) =>
  Array.from({ length: spans }, (_, index) => {
    const from = index * SPAN;

    return `M${point(from, HOOK)}Q${point(from + SPAN / 2, HOOK + 2 * SAG)} ${point(from + SPAN, HOOK)}`;
  }).join("");

/** The bulbs along the wire, evenly spaced, colors in turn, twinkling out of step. */
export const bulbsOf = (spans = SPANS, seed = 25) => {
  const random = createRandom(seed);

  let phase = 0;

  return Array.from({ length: spans * PER_SPAN }, (_, index) => {
    const t = ((index % PER_SPAN) + 0.5) / PER_SPAN;
    const { slope, y } = along(t);
    phase = (phase + random.int(1, PHASES)) % PHASES;

    return {
      color: index % COLORS,
      glint: random.chance(0.18),
      phase,
      tilt: round(((Math.atan(slope) * 180) / Math.PI) * 0.8),
      x: round(Math.floor(index / PER_SPAN) * SPAN + t * SPAN),
      y: round(y),
    } satisfies Bulb;
  });
};
