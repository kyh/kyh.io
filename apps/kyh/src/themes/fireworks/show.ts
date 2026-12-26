import type { Random } from "#/lib/random.ts";
import { createRandom } from "#/lib/random.ts";
import type { Burst, Kind } from "./shells.ts";
import { openShell } from "./shells.ts";

/** Seconds the rack takes to come up and its fuse to be run out across the page. */
export const LAY = 1.3;

/** Seconds a tube's own short fuse burns, from the long one up to its mouth. */
export const LEADER = 0.42;

/** Seconds a mortar's shell climbs before it opens. */
export const CLIMB = 1.25;

/** Seconds past the last shot before the show's called over, its smoke left to clear. */
export const LINGER = 2.2;

/** How far above the page's foot the rack stands, on the ground there. */
export const FOOT = 9;

const GAP = 108;
const GAP_NARROW = 46;
const LEAST = 4;
const EDGE = 40;
const EDGE_NARROW = 18;
const OVERRUN = 150;
const CLOSE = 92;
const CROSSING = 21;
const PACE = [34, 96] as const;
const CAKE_SHOTS = 5;
const CAKE = [31, 44] as const;
const CAKE_NARROW = [25, 35] as const;
const CAKE_EVERY = 0.2;
const DOCK = 128;
const DOCK_NARROW = 100;
const NARROW = 640;
const HELD = [0.5, 0.33, 0.14] as const;
const HELD_AT = 0.72;
const VOLLEY = 0.17;
const TRIES = 7;
const FRESH = 1.8;
const REACH = 0.62;
const HIGH = [0.17, 0.44] as const;
const HIGH_NARROW = [0.12, 0.3] as const;
const RESIZED = 0.25;
const FULL = 780;

const SHELLS = ["peony", "mum", "blossom", "crackle", "ring", "palm"] as const;

/** One firework standing on the rack: a mortar fires one shell, a cake a quick fan of small ones and a big one after. */
export interface Tube {
  kind: "cake" | "mortar";
  x: number;
  width: number;
  height: number;
  /** Tilt from upright, radians. */
  tilt: number;
  /** The show's time when the long fuse reached it; null until then. */
  lit: number | null;
  fired: number;
  /** Its short fuse waits, smoldering, for the long one to be all burnt, and goes up with the finale. */
  held: boolean;
  /** The show's time of its latest shot. */
  shotAt: number;
}

/** A shell climbing to where it'll open. */
export interface Climb {
  kind: Kind;
  at: number;
  seconds: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  scale: number;
  seed: number;
}

/** The stretch of fuse that's burnt, a flame at each end still burning. It runs on a little past the page once there's no more, for its ash to go cold. */
export interface Burnt {
  left: number;
  right: number;
}

/** Laying: the fuse being run out. Ready: unlit. Burning: alight, or its shells still up. Over: nothing left. */
export type Phase = "burning" | "laying" | "over" | "ready";

export interface Show {
  phase: Phase;
  width: number;
  height: number;
  time: number;
  /** The show's time when this rack was laid. */
  laidAt: number;
  tubes: Tube[];
  burnt: Burnt | null;
  climbs: Climb[];
  bursts: Burst[];
  /** Which side of the page the last and biggest shell opens on, the rest of the finale on the other. */
  finale: -1 | 1;
  /** The kinds still to go up, shuffled. */
  deck: Kind[];
  /** The show's time when every tube had been lit; null until then. */
  allLit: number | null;
  random: Random;
}

/** What a step of the show did, for whoever draws it: shots leaving their tubes. */
export interface Shot {
  tube: Tube;
  climb: Climb;
}

const scaleOf = (width: number, height: number) =>
  Math.min(1.1, Math.max(0.5, Math.min(width * 1.15, height) / FULL));

const rackOf = (width: number, finale: Show["finale"], random: Random) => {
  const narrow = width < NARROW;
  const edge = narrow ? EDGE_NARROW : EDGE;
  const room = width - edge - CLOSE;
  const count = Math.max(LEAST, Math.round(room / (narrow ? GAP_NARROW : GAP)));
  const step = room / count;
  const [slim, broad] = narrow ? CAKE_NARROW : CAKE;
  const dock = narrow ? DOCK_NARROW : DOCK;

  const held = new Set(HELD.map((share) => Math.floor((finale === 1 ? share : 1 - share) * count)));

  return Array.from({ length: count }, (_, index) => {
    const x = edge + step * (index + 0.5) + random.range(-0.16, 0.16) * step;
    const cake = Math.abs(x - width / 2) < dock || (!held.has(index) && random.chance(0.16));

    return {
      fired: 0,
      height: cake ? random.range(17, 23) : random.range(34, 47),
      held: held.has(index),
      kind: cake ? "cake" : "mortar",
      lit: null,
      shotAt: Number.NEGATIVE_INFINITY,
      tilt: cake ? 0 : random.range(-0.05, 0.05),
      width: cake ? random.range(slim, broad) : random.range(13, 17),
      x,
    } satisfies Tube;
  });
};

const shotsOf = (tube: Tube) => (tube.kind === "cake" ? CAKE_SHOTS : 1);

/** A fresh rack across the page, its fuse yet to be run out. Whatever's still in the sky stays up. */
export const lay = (show: Show) => {
  show.finale = show.random.chance(0.5) ? 1 : -1;
  show.tubes = rackOf(show.width, show.finale, show.random);
  show.burnt = null;
  show.allLit = null;
  show.laidAt = show.time;
  show.phase = "laying";
};

/** A show with its first rack going up. */
export const createShow = (width: number, height: number, seed = 1) => {
  const show: Show = {
    allLit: null,
    burnt: null,
    bursts: [],
    climbs: [],
    deck: [],
    finale: 1,
    height,
    laidAt: 0,
    phase: "laying",
    random: createRandom(seed),
    time: 0,
    tubes: [],
    width,
  };

  lay(show);

  return show;
};

/** The page changing size under the show: everything moves with it. */
export const resize = (show: Show, width: number, height: number) => {
  const ratio = width / Math.max(1, show.width);

  for (const tube of show.tubes) {
    tube.x *= ratio;
  }

  if (show.burnt) {
    show.burnt.left *= ratio;
    show.burnt.right *= ratio;
  }

  show.width = width;
  show.height = height;

  if (Math.abs(ratio - 1) > RESIZED && (show.phase === "laying" || show.phase === "ready")) {
    lay(show);
  }
};

/** Touches fire to the fuse at a place along it: it burns away from there, both ways at once if there's fuse both ways. */
export const light = (show: Show, x: number) => {
  if (show.phase !== "ready") {
    return false;
  }

  const at = Math.min(show.width, Math.max(0, x));
  show.burnt = { left: at, right: at };
  show.phase = "burning";

  return true;
};

/** How fast the fuse burns, in pixels a second: across any page in about the same time. */
export const paceOf = (width: number) => Math.min(PACE[1], Math.max(PACE[0], width / CROSSING));

/** Where the fuse is alight. */
export const flamesOf = ({ burnt, width }: Pick<Show, "burnt" | "width">) =>
  burnt
    ? [burnt.left, burnt.right].filter(
        (x, index) => (index === 0 && x > 0) || (index === 1 && x < width),
      )
    : [];

const nextKind = (show: Show) => {
  const left = show.tubes.filter((tube) => tube.fired < shotsOf(tube)).length;

  if (left <= 1) {
    return "willow";
  }

  if (show.deck.length === 0) {
    show.deck = [...SHELLS];
  }

  return show.deck.splice(show.random.int(0, show.deck.length), 1)[0] ?? "peony";
};

const sideOf = ({ allLit, finale }: Show, tube: Tube, last: boolean) => {
  if (last) {
    return finale;
  }

  return tube.held && allLit !== null ? -finale : null;
};

const aimFrom = (show: Show, tube: Tube, opens: Kind) => {
  const { bursts, climbs, height, random, time, width } = show;

  const taken = [
    ...bursts.filter(({ at, kind }) => kind !== "pop" && time - at < FRESH),
    ...climbs.filter(({ kind }) => kind !== "pop").map(({ toX: x, toY: y }) => ({ x, y })),
  ];

  const own = tube.x < width / 2 ? -1 : 1;
  const last = opens === "willow";
  const [highest, lowest] = width < NARROW ? HIGH_NARROW : HIGH;
  let best = { room: Number.NEGATIVE_INFINITY, x: tube.x, y: height * 0.3 };

  for (let index = 0; index < TRIES; index += 1) {
    const either = index % 2 === 0 ? own : -own;
    const side = sideOf(show, tube, last) ?? either;
    const x = width / 2 + side * random.range(0.58, 0.88) * (width / 2);
    const y = height * random.range(highest, last ? (highest + lowest) / 2 : lowest);
    const clear = Math.min(width, ...taken.map((other) => Math.hypot(other.x - x, other.y - y)));
    const lean = Math.abs(x - tube.x);
    const room = lean > REACH * width ? 0 : clear - lean * 0.35;

    if (room > best.room) {
      best = { room, x, y };
    }
  }

  return best;
};

const mortarShot = (show: Show, tube: Tube) => {
  const { height, random, width } = show;
  const kind = nextKind(show);
  const { x, y } = aimFrom(show, tube, kind);

  return {
    kind,
    scale: scaleOf(width, height) * (kind === "willow" ? 1.15 : random.range(0.82, 1.08)),
    seconds: CLIMB * random.range(0.92, 1.1),
    toX: x,
    toY: y,
  };
};

const cakeShot = (show: Show, tube: Tube) => {
  const { height, random, width } = show;
  const fan = tube.fired / (CAKE_SHOTS - 2) - 0.5;
  const scale = scaleOf(width, height);

  return {
    kind: "pop" as const,
    scale: scale * random.range(0.8, 1.05),
    seconds: 0.72,
    toX: tube.x + fan * 300 * scale,
    toY: height * (0.66 + 0.12 * Math.abs(fan)) - random.range(0, 24),
  };
};

const fire = (show: Show, tube: Tube, mouth: number) => {
  const small = tube.kind === "cake" && tube.fired < CAKE_SHOTS - 1;
  const aim = small ? cakeShot(show, tube) : mortarShot(show, tube);

  const climb = {
    ...aim,
    at: show.time,
    fromX: tube.x + Math.sin(tube.tilt) * tube.height,
    fromY: show.height - mouth,
    seed: show.random.int(1, 1_000_000),
  } satisfies Climb;

  tube.fired += 1;
  tube.shotAt = show.time;
  show.climbs.push(climb);

  return { climb, tube } satisfies Shot;
};

const burn = (show: Show, seconds: number) => {
  const { burnt, width } = show;

  if (burnt) {
    const far = paceOf(width) * seconds;
    burnt.left = Math.max(-OVERRUN, burnt.left - far);
    burnt.right = Math.min(width + OVERRUN, burnt.right + far);

    for (const tube of show.tubes) {
      if (tube.lit === null && tube.x >= burnt.left && tube.x <= burnt.right) {
        tube.lit = show.time;
      }
    }

    if (show.allLit === null && show.tubes.every(({ lit }) => lit !== null)) {
      show.allLit = show.time;
    }
  }
};

const goesAt = ({ allLit, tubes }: Pick<Show, "allLit" | "tubes">, tube: Tube) => {
  if (tube.lit === null || (tube.held && allLit === null)) {
    return Number.POSITIVE_INFINITY;
  }

  return tube.held && allLit !== null
    ? allLit + LEADER * 1.5 + VOLLEY * tubes.filter(({ held }) => held).indexOf(tube)
    : tube.lit + LEADER;
};

/** Whether a tube's short fuse only glows, waiting for the finale. */
export const isWaiting = (show: Show, tube: Tube) =>
  tube.held && tube.lit !== null && leaderBurnt(show, tube) === HELD_AT;

const isDue = (show: Show, tube: Tube) =>
  tube.fired < shotsOf(tube) && show.time >= goesAt(show, tube) + tube.fired * CAKE_EVERY;

/** How much of a tube's own short fuse has burnt: a held one waits, most of the way up. */
export const leaderBurnt = (show: Show, tube: Tube) => {
  if (tube.lit === null) {
    return 0;
  }

  const share = (show.time - tube.lit) / LEADER;
  const left = (goesAt(show, tube) - show.time) / LEADER;

  return tube.held ? Math.max(Math.min(share, HELD_AT), Math.min(1, 1 - left)) : Math.min(1, share);
};

const settle = (show: Show) => {
  if (show.phase === "laying" && show.time >= show.laidAt + LAY) {
    show.phase = "ready";
  }

  if (
    show.phase === "burning" &&
    show.climbs.length === 0 &&
    flamesOf(show).length === 0 &&
    show.tubes.every((tube) => tube.fired === shotsOf(tube)) &&
    show.bursts.every(({ at }) => show.time - at > LINGER)
  ) {
    show.phase = "over";
  }
};

/** The show a moment on: the fuse burns, tubes it's reached fire, shells climb and open, and what's burnt out goes. Returns the shots fired. */
export const stepShow = (show: Show, seconds: number) => {
  const dt = Math.min(seconds, 1 / 20);
  show.time += dt;
  burn(show, dt);

  const shots: Shot[] = [];

  for (const tube of show.tubes) {
    if (isDue(show, tube)) {
      shots.push(fire(show, tube, tube.height + FOOT));
    }
  }

  show.climbs = show.climbs.filter((climb) => {
    const climbing = show.time < climb.at + climb.seconds;

    if (!climbing) {
      const { kind, scale, toX: x, toY: y } = climb;
      show.bursts.push(openShell({ at: show.time, kind, scale, x, y }, show.random));
    }

    return climbing;
  });
  show.bursts = show.bursts.filter(({ at, life }) => show.time - at < life);
  settle(show);

  return shots;
};

/** Where a climbing shell is, a share of the way up its climb: fast off the ground, slowing to nothing at the top. */
export const climbAt = ({ fromX, fromY, toX, toY }: Climb, share: number) => {
  const t = Math.min(1, Math.max(0, share));

  return { x: fromX + (toX - fromX) * t, y: fromY + (toY - fromY) * (1 - (1 - t) ** 2) };
};

/** Whether anything's in the sky. */
export const isUp = ({ bursts, climbs }: Show) => bursts.length > 0 || climbs.length > 0;
