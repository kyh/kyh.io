import type { Random } from "#/lib/random.ts";

/** What a shell does when it opens. */
export type Kind = "blossom" | "crackle" | "mum" | "palm" | "peony" | "pop" | "ring" | "willow";

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const rgb = (r: number, g: number, b: number) => ({ b, g, r }) satisfies Rgb;

const RED = rgb(255, 52, 40);
const GOLD = rgb(255, 190, 74);
const AMBER = rgb(255, 122, 36);
const SILVER = rgb(255, 232, 206);
const PLUM = rgb(255, 84, 142);
const JADE = rgb(74, 226, 160);

/** A shell's stars burn from one color to the next, its heart its own. */
export interface Colors {
  first: Rgb;
  last: Rgb;
  heart: Rgb;
}

const BRIGHT = [
  { first: RED, heart: GOLD, last: AMBER },
  { first: GOLD, heart: RED, last: RED },
  { first: PLUM, heart: SILVER, last: RED },
  { first: JADE, heart: GOLD, last: GOLD },
  { first: SILVER, heart: PLUM, last: GOLD },
] as const satisfies readonly Colors[];

const BLOSSOM = { first: PLUM, heart: GOLD, last: RED } as const satisfies Colors;
const BROCADE = { first: GOLD, heart: SILVER, last: AMBER } as const satisfies Colors;

interface Flight {
  stars: number;
  pace: number;
  drag: number;
  fall: number;
  life: readonly [number, number];
  tail: number;
  width: number;
  twinkle: number;
}

const FLIGHTS = {
  blossom: {
    drag: 1.9,
    fall: 46,
    life: [2.1, 2.5],
    pace: 430,
    stars: 170,
    tail: 0.2,
    twinkle: 0.2,
    width: 2.3,
  },
  crackle: {
    drag: 1.7,
    fall: 60,
    life: [1.7, 2.8],
    pace: 370,
    stars: 130,
    tail: 0.26,
    twinkle: 1,
    width: 2,
  },
  mum: {
    drag: 1.5,
    fall: 62,
    life: [2.3, 2.9],
    pace: 370,
    stars: 130,
    tail: 0.75,
    twinkle: 0.15,
    width: 2,
  },
  palm: {
    drag: 1.3,
    fall: 96,
    life: [2.3, 2.9],
    pace: 360,
    stars: 22,
    tail: 0.95,
    twinkle: 0.3,
    width: 2.7,
  },
  peony: {
    drag: 1.75,
    fall: 58,
    life: [1.2, 2.5],
    pace: 430,
    stars: 170,
    tail: 0.3,
    twinkle: 0.1,
    width: 2.4,
  },
  pop: {
    drag: 2.1,
    fall: 60,
    life: [0.8, 1.3],
    pace: 230,
    stars: 42,
    tail: 0.2,
    twinkle: 0.4,
    width: 1.9,
  },
  ring: {
    drag: 1.7,
    fall: 52,
    life: [2, 2.4],
    pace: 430,
    stars: 64,
    tail: 0.2,
    twinkle: 0.1,
    width: 2.5,
  },
  willow: {
    drag: 1.12,
    fall: 88,
    life: [3.4, 4.4],
    pace: 300,
    stars: 110,
    tail: 1.35,
    twinkle: 0.55,
    width: 1.8,
  },
} as const satisfies Record<Kind, Flight>;

const HEARTS = {
  blossom: 26,
  crackle: 0,
  mum: 40,
  palm: 0,
  peony: 48,
  pop: 0,
  ring: 0,
  willow: 0,
};

/** One star thrown by a shell: how fast it left, how long it burns, how near it is (0 far, 1 near). */
export interface Star {
  vx: number;
  vy: number;
  life: number;
  near: number;
  /** Its own beat, 0 to 1, for twinkling out of step with the rest. */
  beat: number;
  heart: boolean;
}

/** A shell, open: where and when, and every star it threw. Where a star is follows from its age alone. */
export interface Burst {
  kind: Kind;
  x: number;
  y: number;
  /** The show's time when it opened. */
  at: number;
  scale: number;
  colors: Colors;
  drag: number;
  fall: number;
  tail: number;
  width: number;
  twinkle: number;
  /** Seconds until its last star's out. */
  life: number;
  stars: Star[];
}

const UNEVEN: Partial<Record<Kind, number>> = { blossom: 0.02, ring: 0.06 };
const PETALS = 5;
const SMALL = 0.7;

const directionOf = (
  kind: Kind,
  {
    count,
    index,
    random,
    squash,
  }: { count: number; index: number; random: Random; squash: number },
) => {
  const loose = kind === "ring" ? random.range(-0.45, 0.45) : 0;
  const around = ((index + loose) / count) * Math.PI * 2;

  if (kind === "ring") {
    return { near: 0.5 + Math.sin(around) / 2, x: Math.cos(around), y: Math.sin(around) * squash };
  }

  if (kind === "blossom") {
    const petal = Math.abs(Math.sin((around * PETALS) / 2));
    const layer = 1 - (index % 3) * 0.2;
    const reach = (0.3 + 0.7 * petal ** 0.7) * layer;

    return {
      near: 0.7,
      x: Math.sin(around) * reach,
      y: -Math.cos(around) * reach,
    };
  }

  const height = 1 - (2 * (index + 0.5)) / count;
  const turn = index * Math.PI * (3 - Math.sqrt(5)) + random.range(-0.16, 0.16);
  const flat = Math.sqrt(1 - height * height);

  return { near: 0.5 + (Math.sin(turn) * flat) / 2, x: Math.cos(turn) * flat, y: height };
};

const colorsOf = (kind: Kind, scale: number, random: Random) => {
  if (kind === "willow" || kind === "palm") {
    return BROCADE;
  }

  if (kind === "blossom") {
    return BLOSSOM;
  }

  return random.pick(scale < SMALL ? BRIGHT.filter(({ first }) => first !== SILVER) : BRIGHT);
};

/** A shell of a kind opened at a point, its stars thrown. */
export const openShell = (
  { at, kind, scale, x, y }: Pick<Burst, "at" | "kind" | "scale" | "x" | "y">,
  random: Random,
) => {
  const flight = FLIGHTS[kind];
  const [shortest, longest] = flight.life;
  const lean = kind === "blossom" ? random.range(-0.3, 0.3) : random.range(0, Math.PI * 2);
  const cos = Math.cos(lean);
  const sin = Math.sin(lean);
  const uneven = UNEVEN[kind] ?? 0.07;
  const squash = random.range(0.28, 0.92);

  const thrown = (count: number, pattern: Kind, pace: number, heart: boolean) =>
    Array.from({ length: count }, (_, index) => {
      const way = directionOf(pattern, { count, index, random, squash });
      const speed = flight.pace * scale * pace * random.range(1 - uneven, 1 + uneven);

      return {
        beat: random.next(),
        heart,
        life: random.range(shortest, longest) * (heart ? 0.8 : 1),
        near: way.near,
        vx: (way.x * cos - way.y * sin) * speed,
        vy: (way.x * sin + way.y * cos) * speed,
      } satisfies Star;
    });

  const stars = [
    ...thrown(flight.stars, kind, 1, false),
    ...thrown(HEARTS[kind], "pop", 0.46, true),
  ];

  return {
    at,
    colors: colorsOf(kind, scale, random),
    drag: flight.drag,
    fall: flight.fall * scale,
    kind,
    life: Math.max(...stars.map(({ life }) => life)),
    scale,
    stars,
    tail: flight.tail,
    twinkle: flight.twinkle,
    width: flight.width * Math.max(0.75, scale),
    x,
    y,
  } satisfies Burst;
};

/** How far a star's own pace has carried it, and how far it's fallen, at an age: thrown hard, slowed by the air, then sinking. */
export const carryOf = ({ drag, fall }: Pick<Burst, "drag" | "fall">, age: number) => {
  const reach = (1 - Math.exp(-drag * age)) / drag;

  return { drop: (fall * (age - reach)) / drag, reach };
};

/** How brightly a star burns at an age: whole, then dying away toward its end, twinkling if its kind does. */
export const burnOf = (star: Star, age: number, twinkle: number) => {
  if (age < 0 || age >= star.life) {
    return 0;
  }

  const spent = age / star.life;
  const dying = 1 - spent ** 3;
  const beat = Math.sin((star.beat * 7 + age * (9 + star.beat * 8)) * Math.PI);
  const flicker = 1 - twinkle * Math.max(0, (spent - 0.45) / 0.55) * (0.5 + beat / 2);

  return dying * flicker * (0.55 + 0.45 * star.near);
};
