import type { Random } from "#/lib/random.ts";

const MOST_SPARKS = 260;
const MOST_WISPS = 40;
const GRAVITY = 520;
const DRAG = 2.2;

/** A bit of something burning, flung off. */
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

/** A curl of smoke, rising and thinning. */
export interface Wisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

/** What hangs in the air near the ground: sparks off the fuse and out of the tubes, and their smoke. */
export interface Air {
  sparks: Spark[];
  wisps: Wisp[];
  /** Sparks and wisps owed to steady sources, carried between frames. */
  owed: { sparks: number; wisps: number };
  random: Random;
}

export const createAir = (random: Random) => {
  const air: Air = { owed: { sparks: 0, wisps: 0 }, random, sparks: [], wisps: [] };

  return air;
};

/** Throws sparks from a point: `up` is the way (radians, 0 straight up), `spread` how far either side of it. */
export const throwSparks = (
  air: Air,
  {
    count,
    pace,
    spread,
    up = 0,
    x,
    y,
  }: { x: number; y: number; count: number; pace: number; spread: number; up?: number },
) => {
  const { random, sparks } = air;

  for (let index = 0; index < count && sparks.length < MOST_SPARKS; index += 1) {
    const way = up + random.range(-spread, spread);
    const speed = pace * random.range(0.25, 1);

    sparks.push({
      age: 0,
      life: random.range(0.16, 0.62),
      size: random.range(0.6, 1.5),
      vx: Math.sin(way) * speed,
      vy: -Math.cos(way) * speed,
      x,
      y,
    });
  }
};

/** Lets a curl of smoke go from a point. */
export const loose = (air: Air, x: number, y: number, size = 1) => {
  const { random, wisps } = air;

  if (wisps.length < MOST_WISPS) {
    wisps.push({
      age: 0,
      life: random.range(1.3, 2.4),
      size: size * random.range(0.7, 1.2),
      vx: random.range(-5, 9),
      vy: -random.range(16, 34),
      x,
      y,
    });
  }
};

/** A flame at a point for a moment (an ember, if it's hardly fierce, only smokes): it spits sparks and gives off smoke, as many either way as the time it's burned. */
export const smolder = (air: Air, x: number, y: number, seconds: number, fierce = 1) => {
  air.owed.sparks += fierce < 0.2 ? 0 : seconds * 105 * fierce;
  air.owed.wisps += seconds * (fierce < 0.2 ? 1.2 : 5);
  const sparks = Math.floor(air.owed.sparks);
  const wisps = Math.floor(air.owed.wisps);
  air.owed.sparks -= sparks;
  air.owed.wisps -= wisps;
  throwSparks(air, { count: sparks, pace: 190 * fierce, spread: 1.7, x, y });

  for (let index = 0; index < wisps; index += 1) {
    loose(air, x, y - 4, 0.7);
  }
};

/** The air a moment on, the ground at `floor`. */
export const stepAir = (air: Air, seconds: number, floor: number) => {
  const slow = Math.exp(-DRAG * seconds);

  for (const spark of air.sparks) {
    spark.age += seconds;
    spark.vx *= slow;
    spark.vy = spark.vy * slow + GRAVITY * seconds;
    spark.x += spark.vx * seconds;
    spark.y += spark.vy * seconds;

    if (spark.y > floor && spark.vy > 0) {
      spark.y = floor;
      spark.vy *= -0.3;
    }
  }

  for (const wisp of air.wisps) {
    wisp.age += seconds;
    wisp.x += (wisp.vx + Math.sin(wisp.age * 3 + wisp.size * 9) * 7) * seconds;
    wisp.y += wisp.vy * seconds;
  }

  air.sparks = air.sparks.filter(({ age, life }) => age < life);
  air.wisps = air.wisps.filter(({ age, life }) => age < life);
};

export const isClear = ({ sparks, wisps }: Air) => sparks.length === 0 && wisps.length === 0;
