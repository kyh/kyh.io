import type { Show, Tube } from "./show.ts";
import { EMBER, glowOf, stamp, WARM } from "./light.ts";
import { paintFuseFire } from "./paint-fire.ts";
import { paintAsh, paintCord, paintSand, paintScraps, paintTube } from "./paint-props.ts";
import { paintPaving, paintShadow } from "./paint-paving.ts";
import { flamesOf, FOOT, footOf, isSpent, isWaiting, LAY, leaderBurnt } from "./show.ts";

/** How far above the page's foot its fuse runs, the same in every window, so that two side by side meet. */
export const FUSE = 9;

/** How tall a strip along the page's foot the rack's drawn on. */
export const STRIP = 190;

const CORD = 3;
const LEADER_CORD = 1.7;
const STEP = 9;
const POP = 0.38;
const WAITING = 0.08;
const ASH = 140;
const ASHES = 7;
const KICK = 0.22;

/** Where the fuse lies at a place along it: loosely, but level where it leaves the page. */
export const fuseAt = ({ height, width }: Pick<Show, "height" | "width">, x: number) => {
  const near = Math.min(1, Math.max(0, (width - x) / 60));

  return height - FUSE + near * (1.1 * Math.sin(x / 57) + 0.5 * Math.sin(x / 19 + 1));
};

const cordBetween = (show: Show, from: number, to: number) => {
  const path = new Path2D();
  path.moveTo(from, fuseAt(show, from));

  for (let x = Math.ceil(from / STEP) * STEP; x < to; x += STEP) {
    path.lineTo(x, fuseAt(show, x));
  }

  path.lineTo(to, fuseAt(show, to));

  return path;
};

const mouthOf = ({ height, tilt, x }: Tube, floor: number) => ({
  x: x + Math.sin(tilt) * height,
  y: floor - Math.cos(tilt) * height,
});

const leaderOf = (show: Show, tube: Tube, share: number) => {
  const mouth = mouthOf(tube, show.height - footOf(tube));
  const side = tube.width / 2 + 3.5;

  const points = [
    { x: tube.x, y: fuseAt(show, tube.x) },
    { x: tube.x - side * 1.5, y: show.height - FUSE - 1 },
    { x: mouth.x - side * 1.3, y: mouth.y - 5 },
    { x: mouth.x - 1, y: mouth.y },
  ] as const;

  const [a, b, c, d] = points;
  const rest = 1 - share;

  return {
    x:
      rest ** 3 * a.x +
      3 * rest ** 2 * share * b.x +
      3 * rest * share ** 2 * c.x +
      share ** 3 * d.x,
    y:
      rest ** 3 * a.y +
      3 * rest ** 2 * share * b.y +
      3 * rest * share ** 2 * c.y +
      share ** 3 * d.y,
  };
};

const LEADER_JOINTS = 14;

const leaderPath = (show: Show, tube: Tube, burnt: number) => {
  const path = new Path2D();
  const from = leaderOf(show, tube, burnt);
  path.moveTo(from.x, from.y);

  for (let joint = 1; joint <= LEADER_JOINTS; joint += 1) {
    const at = leaderOf(show, tube, burnt + ((1 - burnt) * joint) / LEADER_JOINTS);
    path.lineTo(at.x, at.y);
  }

  return path;
};

/** A point alight, and how fiercely, 0 to 1. */
export interface Fire {
  x: number;
  y: number;
  fierce: number;
}

/** Every point alight on the ground: the ends of the long fuse, and the short ones up to tubes about to fire. */
export const firesOf = (show: Show) => [
  ...flamesOf(show).map((x) => ({ fierce: 1, x, y: fuseAt(show, x) })),
  ...show.tubes.flatMap((tube) => {
    const burnt = leaderBurnt(show, tube);

    const fierce = isWaiting(show, tube) ? WAITING : 0.5;

    return burnt > 0 && burnt < 1 ? [{ fierce, ...leaderOf(show, tube, burnt) }] : [];
  }),
];

const outBack = (share: number) => {
  const t = Math.min(1, Math.max(0, share)) - 1;

  return 1 + 2.4 * t ** 3 + 1.4 * t ** 2;
};

const riseOf = (show: Show, tube: Tube) =>
  outBack((show.time - show.laidAt - (tube.x / show.width) * (LAY - POP)) / POP);

const kickOf = (show: Show, tube: Tube) => {
  const since = (show.time - tube.shotAt) / KICK;

  return since < 1 ? Math.sin(since * Math.PI) * (tube.kind === "cake" ? 1.6 : 4) : 0;
};

const paintTubes = (context: CanvasRenderingContext2D, show: Show) => {
  for (const tube of show.tubes) {
    const rise = Math.max(0, riseOf(show, tube));

    context.save();
    context.translate(tube.x, show.height - FOOT + (tube.kind === "mortar" ? 3 : 0));
    paintShadow(context, (tube.width / 2 + (tube.kind === "mortar" ? 7 : 0)) * rise);
    context.restore();
    context.save();
    context.translate(tube.x, show.height - footOf(tube) + kickOf(show, tube));
    context.rotate(tube.tilt);
    context.scale(rise, rise);
    paintTube(context, tube, isSpent(tube));
    context.restore();

    if (tube.kind === "mortar" && rise > 0.05) {
      context.save();
      context.translate(tube.x, show.height - FOOT);
      context.scale(1, Math.min(1, rise));
      paintSand(context, tube.width / 2, tube.seed);
      context.restore();
    }

    if (show.time - show.laidAt > LAY && leaderBurnt(show, tube) < 1) {
      paintCord(context, leaderPath(show, tube, leaderBurnt(show, tube)), LEADER_CORD);
    }
  }
};

const paintFuse = (context: CanvasRenderingContext2D, show: Show) => {
  const { burnt, width } = show;
  const laid = Math.min(1, (show.time - show.laidAt) / LAY);
  const reach = width * (1 - (1 - laid) ** 2);

  if (!burnt) {
    paintCord(context, cordBetween(show, 0, reach), CORD);

    return;
  }

  const from = Math.max(0, burnt.left);
  const to = Math.min(width, burnt.right);

  if (to > from) {
    paintAsh(context, cordBetween(show, from, to), 0);
  }

  for (let index = 0; index < ASHES; index += 1) {
    const [near, far] = [index, index + 1].map((step) => (step / ASHES) * ASH);
    const warm = 1 - index / ASHES;

    for (const [start, end] of [
      [burnt.left + (near ?? 0), Math.min(burnt.right, burnt.left + (far ?? 0))],
      [Math.max(burnt.left, burnt.right - (far ?? 0)), burnt.right - (near ?? 0)],
    ] as const) {
      const [a, b] = [Math.max(0, start), Math.min(width, end)];

      if (b > a) {
        paintAsh(context, cordBetween(show, a, b), warm);
      }
    }
  }

  if (burnt.left > 0) {
    paintCord(context, cordBetween(show, 0, burnt.left), CORD);
  }

  if (burnt.right < width) {
    paintCord(context, cordBetween(show, burnt.right, width), CORD);
  }
};

const paintEmbers = (context: CanvasRenderingContext2D, show: Show) => {
  context.globalCompositeOperation = "lighter";

  for (const [index, x] of flamesOf(show).entries()) {
    const back = show.burnt && index === 0 && show.burnt.left > 0 ? 1 : -1;

    for (let step = 1; step < 9; step += 1) {
      const at = x + back * step * 5.5;
      const breath = 0.6 + 0.4 * Math.sin(show.time * 11 + step * 2.3);

      stamp(context, glowOf(WARM), {
        alpha: 0.75 * (1 - step / 9) ** 1.6 * breath,
        radius: 4.4,
        x: at,
        y: fuseAt(show, at),
      });
    }
  }

  context.globalCompositeOperation = "source-over";
};

const SHADE = 4;
const NIGHT = 0.5;

let shade: HTMLCanvasElement | null = null;

/** Lays the night over what's drawn so far, thin where a fire's near or a burst's overhead, so that it's seen in its own colors by their light. */
export const lightProps = (
  context: CanvasRenderingContext2D,
  show: Show,
  { fires, floor, width }: { fires: readonly Fire[]; floor: number; width: number },
) => {
  shade ??= document.createElement("canvas");
  const night = shade.getContext("2d");
  const across = Math.ceil(width / SHADE);
  const tall = Math.ceil(STRIP / SHADE);
  const top = floor - STRIP;

  if (!night) {
    return;
  }

  if (shade.width !== across || shade.height !== tall) {
    shade.width = across;
    shade.height = tall;
  }

  night.setTransform(1, 0, 0, 1, 0, 0);
  night.globalAlpha = 1;
  night.globalCompositeOperation = "copy";
  night.fillStyle = `rgb(8 2 5 / ${NIGHT})`;
  night.fillRect(0, 0, across, tall);
  night.globalCompositeOperation = "destination-out";
  night.setTransform(1 / SHADE, 0, 0, 1 / SHADE, 0, -top / SHADE);

  for (const { fierce, x, y } of fires) {
    stamp(night, glowOf(WARM), { alpha: fierce, radius: 190, x, y: y - 6 });
  }

  const overhead = show.bursts.map(({ at, colors, kind, scale, x }) => ({
    color: colors.first,
    flash: Math.exp(-2.6 * (show.time - at)) * (kind === "pop" ? 0.3 : 0.9) * scale,
    x,
  }));

  for (const { flash, x } of overhead) {
    stamp(night, glowOf(WARM), { alpha: flash, radius: 620, x, y: top });
  }

  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-atop";
  context.drawImage(shade, 0, top, across * SHADE, tall * SHADE);

  for (const { color, flash, x } of overhead) {
    stamp(context, glowOf(color), { alpha: flash * 0.22, radius: 460, x, y: top + 40 });
  }

  for (const { fierce, x, y } of fires) {
    stamp(context, glowOf(WARM), { alpha: 0.42 * fierce, radius: 70, x, y: y - 4 });
  }

  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
};

const paintMuzzles = (context: CanvasRenderingContext2D, show: Show) => {
  context.globalCompositeOperation = "lighter";

  for (const tube of show.tubes) {
    const since = show.time - tube.shotAt;

    if (since < 0.16) {
      const mouth = mouthOf(tube, show.height - footOf(tube));

      stamp(context, glowOf(WARM, true), {
        alpha: 1 - since / 0.16,
        radius: tube.kind === "cake" ? 34 : 62,
        x: mouth.x,
        y: mouth.y - 8,
      });
    }
  }

  context.globalCompositeOperation = "source-over";
};

const paintLitter = (context: CanvasRenderingContext2D, show: Show) => {
  for (const { height, seed, shotAt, x } of show.tubes.filter(isSpent)) {
    if (show.time > shotAt) {
      paintScraps(context, { ago: show.time - shotAt, seed, x, y: show.height - FOOT }, height);
    }
  }
};

/** The rack along the page's foot: tubes, fuse, what's burning, and their light on each other. `stand` puts something else on the ground with them, lit by its own `lamps`. */
export const paintGround = (
  context: CanvasRenderingContext2D,
  show: Show,
  { lamps, stand }: { lamps: readonly Fire[]; stand: (context: CanvasRenderingContext2D) => void },
) => {
  const { height, width } = show;
  const fires = firesOf(show);
  paintPaving(context, { along: { from: 0, middle: width / 2 }, height, width });
  paintTubes(context, show);
  paintFuse(context, show);
  paintLitter(context, show);
  stand(context);

  const shots = show.tubes
    .filter(({ shotAt }) => show.time - shotAt < 0.2)
    .map((tube) => ({
      fierce: 1 - (show.time - tube.shotAt) / 0.2,
      ...mouthOf(tube, show.height - footOf(tube)),
    }));

  lightProps(context, show, {
    fires: [...fires, ...shots, ...lamps],
    floor: show.height,
    width: show.width,
  });
  paintEmbers(context, show);
  paintMuzzles(context, show);

  for (const { fierce, x, y } of fires) {
    if (fierce === 1) {
      paintFuseFire(context, { time: show.time, x, y });
    } else {
      const waiting = fierce === WAITING;
      const breath = 0.75 + 0.25 * Math.sin(show.time * 3 + x);
      context.globalCompositeOperation = "lighter";

      stamp(context, waiting ? glowOf(EMBER) : glowOf(WARM, true), {
        alpha: waiting ? 0.9 * breath : 0.95,
        radius: waiting ? 6 : 13,
        x,
        y,
      });
      context.globalCompositeOperation = "source-over";
    }
  }
};
