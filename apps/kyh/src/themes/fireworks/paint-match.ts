import type { Air } from "./air.ts";
import type { Along } from "./paint-paving.ts";
import type { Match } from "./match.ts";
import type { Show } from "./show.ts";
import type { Tail } from "./tail.ts";
import { headOf } from "./match.ts";
import { paintAir, paintFlame, paintFuseFire } from "./paint-fire.ts";
import { FUSE, lightProps } from "./paint-ground.ts";
import { glowOf, stamp, WARM } from "./light.ts";
import { paintPaving, paintShadow } from "./paint-paving.ts";
import {
  BOX,
  paintAsh,
  paintBoxBack,
  paintBoxFront,
  paintCord,
  paintMatch,
} from "./paint-props.ts";
import { alongTail, partOf } from "./tail.ts";

const CORD = 3;
const CHARS = 0.06;
const CHARRED = 0.6;
const LEAN = 9;
const ASH = 0.24;
const ASHES = 7;

/** The match window's scene, as it is this frame. */
export interface Scene {
  air: Air;
  /** Where this window is along the page, for the paving to run on into it. */
  along: Along;
  box: { x: number; y: number };
  /** How much of the fuse has burnt, from its loose end, and whether it's burning yet. */
  burnt: number;
  burning: boolean;
  /** Where the stretch towards the loose end begins that hasn't burnt yet, lit part way along; 1 if there's none. */
  spared: number;
  /** How much of the fuse has been run out, 0 to 1. */
  grown: number;
  /** The page's own flames about to come in, or just gone out, at this window's left edge: how far along from it. */
  beside: readonly number[];
  height: number;
  /** How bright the box and the fuse's end are lit, to be found by, 0 to 1. */
  lamp: number;
  match: Match;
  show: Show;
  tail: Tail;
  time: number;
  width: number;
}

const paintStick = (context: CanvasRenderingContext2D, match: Match) => {
  const { x, y } = headOf(match);
  const { lean, lit } = match;
  const burnt = lit === null ? 0 : Math.min(CHARRED, 0.05 + lit * CHARS);
  context.save();
  context.translate(x, y);
  context.rotate(lean);
  paintMatch(context, burnt, lit !== null && lit > 0.3);
  context.restore();
};

const paintBox = (context: CanvasRenderingContext2D, { box, match }: Scene) => {
  const inside =
    match.state === "boxed" || (match.state === "held" && match.lit === null && !match.dud);

  context.save();
  context.translate(box.x, box.y);
  paintShadow(context, BOX.width / 2 + 3);
  paintBoxBack(context);
  context.restore();

  if (inside) {
    context.save();
    context.beginPath();
    context.rect(0, 0, box.x * 2, box.y - 8);
    context.clip();
    paintStick(context, match);
    context.restore();
  }

  context.save();
  context.translate(box.x, box.y);
  paintBoxFront(context);
  context.restore();

  if (!inside) {
    paintStick(context, match);
  }
};

export const paintScene = (context: CanvasRenderingContext2D, scene: Scene) => {
  const {
    air,
    along,
    beside,
    box,
    burning,
    burnt,
    grown,
    height,
    lamp,
    match,
    show,
    spared,
    tail,
    time,
    width,
  } = scene;

  const fire = [
    ...(burning ? [{ fierce: 1, ...alongTail(tail, 1 - burnt) }] : []),
    ...(spared < 1 ? [{ fierce: 0.8, ...alongTail(tail, spared) }] : []),
  ];

  const flame = match.flame > 0.02 ? [{ fierce: match.flame, ...headOf(match) }] : [];

  const lamps = [
    { fierce: 0.95 * lamp, x: box.x, y: box.y - 34 },
    { fierce: 0.7 * lamp * grown, ...alongTail(tail, 1) },
  ];

  paintPaving(context, { along, height, width });

  for (let step = 0; step < ASHES; step += 1) {
    const from = 1 - burnt + (step / ASHES) * ASH;
    const to = Math.min(spared, from + ASH / ASHES);

    if (burnt > 0 && to > Math.max(0, from)) {
      paintAsh(context, partOf(tail, Math.max(0, from), to), 1 - step / ASHES);
    }
  }

  if (burnt < 1) {
    paintCord(context, partOf(tail, 0, (1 - burnt) * (1 - (1 - grown) ** 2)), CORD);
  }

  if (spared < 1) {
    paintCord(context, partOf(tail, spared, 1), CORD);
  }

  paintBox(context, scene);
  lightProps(context, show, { fires: [...flame, ...fire, ...lamps], floor: height, width });

  context.globalCompositeOperation = "lighter";

  for (const x of beside) {
    stamp(context, glowOf(WARM), { alpha: 0.24, radius: 120, x, y: height - FUSE });
  }

  context.globalCompositeOperation = "source-over";

  for (const { x, y } of fire) {
    paintFuseFire(context, { time, x, y });
  }

  for (const { fierce, x, y } of flame) {
    const lean = Math.max(-LEAN, Math.min(LEAN, -match.vx * 0.02));
    paintFlame(context, { lean, size: fierce, time, x, y: y - 1 });
  }

  paintAir(context, air);
};
