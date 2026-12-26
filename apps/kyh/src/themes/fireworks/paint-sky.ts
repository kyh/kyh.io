import type { Burst, Kind, Star } from "./shells.ts";
import type { Climb, Show } from "./show.ts";
import { createRandom } from "#/lib/random.ts";
import { glowOf, HOT, mix, css, puffOf, stamp, WARM } from "./light.ts";
import { burnOf, carryOf } from "./shells.ts";
import { climbAt } from "./show.ts";

const LEVELS = 5;
const JOINTS = 14;
const PACKED = 6;
const HOLLOW = 0.55;
const SOME = 6;
const DIMMED = 960;
const CLEAR = 46;
const FLASH = 0.22;
const CRACKLES = 0.55;
const THIN: Partial<Record<Kind, number>> = { blossom: 0.5, pop: 0.8 };
const CLIMB_TAIL = 0.3;
const EMBERS = 34;
const EMBER_LIFE = 0.75;
const SMOKE = 3;

const TRAILS = Array.from({ length: LEVELS }, () => new Path2D());

const levelOf = (burning: number) =>
  Math.min(LEVELS - 1, Math.max(0, Math.ceil(burning * LEVELS) - 1));

const colorAt = ({ colors, kind }: Burst, spent: number, heart: boolean) => {
  if (heart) {
    return colors.heart;
  }

  const turn = kind === "willow" ? spent : (spent - 0.35) / 0.35;

  return mix(colors.first, colors.last, turn);
};

const trailStars = (
  context: CanvasRenderingContext2D,
  burst: Burst,
  {
    age,
    stars,
    thin,
  }: { age: number; thin: number; stars: readonly { star: Star; burning: number }[] },
) => {
  const joint = Math.min(burst.tail, age) / JOINTS;

  for (let back = JOINTS - 1; back >= 0; back -= 1) {
    const from = carryOf(burst, Math.max(0, age - (back + 1) * joint));
    const to = carryOf(burst, age - back * joint);
    const fade = 1 - back / JOINTS;

    for (let level = 0; level < LEVELS; level += 1) {
      TRAILS[level] = new Path2D();
    }

    for (const { burning, star } of stars) {
      const path = TRAILS[levelOf(burning)];
      path?.moveTo(burst.x + star.vx * from.reach, burst.y + star.vy * from.reach + from.drop);
      path?.lineTo(burst.x + star.vx * to.reach, burst.y + star.vy * to.reach + to.drop);
    }

    context.lineWidth = burst.width * (0.35 + 0.65 * fade);

    for (const [level, path] of TRAILS.entries()) {
      context.globalAlpha = ((level + 1) / LEVELS) * fade ** 1.5 * thin;
      context.stroke(path);
    }
  }
};

const starsOf = (burst: Burst, age: number, heart: boolean) =>
  burst.stars.flatMap((star) => {
    const burning = star.heart === heart ? burnOf(star, age, burst.twinkle) : 0;

    return burning > 0.02 ? [{ burning, star }] : [];
  });

const paintCrackle = (
  context: CanvasRenderingContext2D,
  { age, beat, x, y }: { age: number; beat: number; x: number; y: number },
) => {
  const tick = Math.floor(age * 17 + beat * 9);
  const random = createRandom(tick * 7919 + Math.floor(beat * 1_000_000));

  if (!random.chance(0.4)) {
    return;
  }

  const count = random.int(4, 10);
  const wide = random.range(5, 15);
  stamp(context, glowOf(WARM), { alpha: 0.35, radius: wide * 0.8, x, y });

  for (let index = 0; index < count; index += 1) {
    const way = random.range(0, Math.PI * 2);
    const out = wide * Math.sqrt(random.next());

    stamp(context, glowOf(WARM, true), {
      alpha: random.range(0.5, 1),
      radius: random.range(2.4, 6),
      x: x + Math.cos(way) * out,
      y: y + Math.sin(way) * out,
    });
  }
};

const trailRing = (
  context: CanvasRenderingContext2D,
  burst: Burst,
  {
    age,
    stars,
    thin,
  }: { age: number; thin: number; stars: readonly { star: Star; burning: number }[] },
) => {
  const from = carryOf(burst, Math.max(age - burst.tail, age * HOLLOW));
  const to = carryOf(burst, age);
  const color = colorAt(burst, age / burst.life, false);
  context.lineWidth = burst.width;

  for (const { burning, star } of stars) {
    const [x, y] = [burst.x + star.vx * from.reach, burst.y + star.vy * from.reach + from.drop];
    const [endX, endY] = [burst.x + star.vx * to.reach, burst.y + star.vy * to.reach + to.drop];
    const fill = context.createLinearGradient(x, y, endX, endY);
    fill.addColorStop(0, css(color, 0));
    fill.addColorStop(1, css(color, 0.9));
    context.globalAlpha = burning * thin;
    context.strokeStyle = fill;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(endX, endY);
    context.stroke();
  }
};

const spreadOf = (stars: readonly { star: Star }[], reach: number) => {
  const middle = Math.floor(stars.length / 2);
  const some = stars.slice(Math.max(0, middle - SOME), middle + SOME);

  return Math.max(0, ...some.map(({ star }) => Math.hypot(star.vx, star.vy))) * reach;
};

const roomOf = ({ width }: Burst, stars: readonly { star: Star }[], reach: number) => {
  const spread = spreadOf(stars, reach);

  return Math.min(1, 0.8 / stars.length + spread ** 2 / (stars.length * PACKED * width ** 2));
};

const paintBurst = (
  context: CanvasRenderingContext2D,
  burst: Burst,
  { core, time }: { core: number; time: number },
) => {
  const age = time - burst.at;
  const spent = age / burst.life;
  const size = burst.kind === "pop" ? 0.42 : 1;
  const main = colorAt(burst, spent, false);

  stamp(context, glowOf(burst.colors.first), {
    alpha: 0.26 * size * Math.exp(-1.7 * age),
    radius: 460 * burst.scale * size,
    x: burst.x,
    y: burst.y,
  });

  if (age < FLASH) {
    stamp(context, glowOf(mix(burst.colors.first, WARM, 0.4)), {
      alpha: 0.4 * (1 - age / FLASH) ** 1.5,
      radius: 170 * burst.scale * size * (0.6 + age / FLASH),
      x: burst.x,
      y: burst.y,
    });
  }

  for (const heart of [false, true]) {
    const stars = starsOf(burst, age, heart);

    if (stars.length > 0) {
      const color = heart ? burst.colors.heart : main;
      const now = carryOf(burst, age);
      const thin = Math.min(THIN[burst.kind] ?? 1, roomOf(burst, stars, now.reach));
      const glow = glowOf(color, true);
      context.strokeStyle = css(mix(HOT, color, 0.3 + age * 4));
      const trail = burst.kind === "ring" ? trailRing : trailStars;
      trail(context, burst, { age, stars, thin });

      if (!heart && burst.kind !== "ring") {
        const wide = spreadOf(stars, now.reach);
        const left = Math.max(0, 1 - roomOf(burst, stars, now.reach)) ** 0.7;
        const at = { x: burst.x, y: burst.y + now.drop };
        const lit = mix(color, WARM, 0.4);
        stamp(context, glowOf(lit), { alpha: left * 0.34, radius: 18 + wide * 2.1, ...at });
        stamp(context, glowOf(lit, true), { alpha: left * core, radius: 26 + wide * 1.5, ...at });
      }

      if (GLITTERS.has(burst.kind)) {
        paintGlitter(context, burst, age, stars);
      }

      for (const { burning, star } of stars) {
        const pops = burst.kind === "crackle" && age > star.life * CRACKLES;
        const x = burst.x + star.vx * now.reach;
        const y = burst.y + star.vy * now.reach + now.drop;

        stamp(context, glow, {
          alpha: burning * thin * (pops ? 0.3 : 1),
          radius: burst.width * (3.2 + 3 * star.near) * (0.65 + 0.6 * star.beat),
          x,
          y,
        });

        if (pops) {
          paintCrackle(context, { age, beat: star.beat, x, y });
        }
      }
    }
  }
};

const GLITTERS = new Set(["mum", "palm", "willow"]);
const GLITTER = 5;

const paintGlitter = (
  context: CanvasRenderingContext2D,
  burst: Burst,
  age: number,
  stars: readonly { star: Star; burning: number }[],
) => {
  for (const { burning, star } of stars) {
    for (let index = 1; index <= GLITTER; index += 1) {
      const beat = star.beat * 97 + index * 31;
      const shed = Math.floor(age * 9 + (beat % 1)) / 9 - (index * burst.tail) / GLITTER;
      const wink = Math.sin(age * (17 + (beat % 9)) + beat * 5);

      if (shed > 0 && wink > 0.45) {
        const at = carryOf(burst, shed);
        const sink = (age - shed) * 16;
        const out = Math.hypot(star.vx, star.vy) * at.reach;

        stamp(context, glowOf(WARM, true), {
          alpha: burning * wink * (1 - index / (GLITTER + 1)) * Math.min(1, out / CLEAR) ** 2,
          radius: 3.6,
          x: burst.x + star.vx * at.reach + Math.sin(beat) * 5,
          y: burst.y + star.vy * at.reach + at.drop + sink,
        });
      }
    }
  }
};

const paintSmoke = (context: CanvasRenderingContext2D, burst: Burst, time: number) => {
  const age = time - burst.at;

  if (burst.kind === "pop" || age < 0.15) {
    return;
  }

  const thick = Math.min(1, (age - 0.15) * 2) * Math.max(0, 1 - age / burst.life);

  for (let index = 0; index < SMOKE; index += 1) {
    const turn = index * 2.1 + burst.x;

    stamp(context, puffOf(), {
      alpha: 0.12 * thick,
      radius: (70 + age * 46) * burst.scale,
      x: burst.x + Math.cos(turn) * 42 * burst.scale + age * 9,
      y: burst.y + Math.sin(turn) * 34 * burst.scale + age * 7,
    });
  }
};

const paintClimb = (context: CanvasRenderingContext2D, climb: Climb, time: number) => {
  const age = time - climb.at;
  const random = createRandom(climb.seed);
  const small = climb.kind === "pop" ? 0.7 : 1;
  context.fillStyle = css(WARM);

  for (let index = 0; index < EMBERS * small; index += 1) {
    const shed = (index / (EMBERS * small)) * climb.seconds;
    const life = EMBER_LIFE * random.range(0.4, 1) * small;
    const side = random.range(-1, 1);
    const old = age - shed;

    if (old > 0 && old < life) {
      const from = climbAt(climb, shed / climb.seconds);
      const width = 1.5 * (1 - old / life) + 0.4;
      context.globalAlpha = 0.85 * (1 - old / life) ** 1.4;
      context.fillRect(
        from.x + side * 9 * old - width / 2,
        from.y + 46 * old * old + 14 * old,
        width,
        width,
      );
    }
  }

  const head = climbAt(climb, age / climb.seconds);
  context.strokeStyle = css(mix(HOT, WARM, 0.35));

  for (let back = 0; back < JOINTS; back += 1) {
    const from = climbAt(climb, (age - (CLIMB_TAIL * (back + 1)) / JOINTS) / climb.seconds);
    const to = climbAt(climb, (age - (CLIMB_TAIL * back) / JOINTS) / climb.seconds);
    const fade = 1 - back / JOINTS;
    context.globalAlpha = fade ** 1.8;
    context.lineWidth = (0.6 + 1.7 * fade) * small;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
  }

  stamp(context, glowOf(WARM, true), { alpha: 0.95, radius: 13 * small, ...head });
};

/** The show's sky: shells climbing on tails of embers, stars and their trails, and each burst's flash, glow and smoke. */
export const paintSky = (context: CanvasRenderingContext2D, show: Show) => {
  context.lineCap = "butt";
  context.globalCompositeOperation = "source-over";

  for (const burst of show.bursts) {
    paintSmoke(context, burst, show.time);
  }

  context.globalCompositeOperation = "lighter";

  for (const climb of show.climbs) {
    paintClimb(context, climb, show.time);
  }

  for (const burst of show.bursts) {
    paintBurst(context, burst, { core: show.width < DIMMED ? 0.35 : 0.8, time: show.time });
  }

  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
};
