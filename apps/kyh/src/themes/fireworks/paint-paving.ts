import { createRandom } from "#/lib/random.ts";

/** How tall the paving is, from its near edge's foot to its far edge. */
export const PAVING = 26;

const LIP = 4;
const NEAR = PAVING - LIP;
const FAR = 0.94;
const ROWS = [0, 0.24, 0.56, 1] as const;
const SLAB = 86;
const GRAINS = 26;
const STONES = ["#80594d", "#765046", "#8a6154", "#6c4840", "#7c5144"] as const;

/** Where a window sits along the page: how far its left edge is from the page's, and the page's middle, which the joints lead away to. */
export interface Along {
  from: number;
  middle: number;
}

interface Row {
  far: number;
  index: number;
  near: number;
}

type Context = CanvasRenderingContext2D;

const cornersOf = (x: number, deep: number, { from, middle }: Along) => ({
  x: middle + (x - middle) * (FAR + (1 - FAR) * deep) - from,
  y: NEAR * deep,
});

const paintSlab = (context: Context, column: number, { far, index, near }: Row, along: Along) => {
  const random = createRandom((column + 4000) * 7 + index * 104_729);
  const left = (column + index / 2) * SLAB;
  const a = cornersOf(left, far, along);
  const b = cornersOf(left + SLAB, far, along);
  const c = cornersOf(left + SLAB, near, along);
  const d = cornersOf(left, near, along);
  context.fillStyle = random.pick(STONES);
  context.beginPath();
  context.moveTo(a.x + 0.4, a.y + 0.35);
  context.lineTo(b.x - 0.4, b.y + 0.35);
  context.lineTo(c.x - 0.5, c.y - 0.35);
  context.lineTo(d.x + 0.5, d.y - 0.35);
  context.fill();
  context.fillStyle = "rgb(255 214 184 / 0.13)";
  context.fillRect(a.x + 0.6, a.y + 0.35, b.x - a.x - 1.2, 0.6);

  for (let grain = 0; grain < GRAINS; grain += 1) {
    const deep = far + (near - far) * random.range(0.12, 0.9);
    const { x, y } = cornersOf(left + SLAB * random.range(0.03, 0.97), deep, along);
    context.fillStyle = random.chance(0.45) ? "rgb(255 220 196 / 0.12)" : "rgb(14 5 4 / 0.24)";
    context.fillRect(x, y, random.range(0.8, 3.4), 0.6);
  }

  if (near === 1) {
    context.fillStyle = random.pick(["#472c26", "#402722", "#4c3027"] as const);
    context.fillRect(d.x + 0.5, NEAR + 0.5, c.x - d.x - 1, LIP);
    context.fillStyle = "rgb(255 214 184 / 0.34)";
    context.fillRect(d.x + 0.5, NEAR - 0.35, c.x - d.x - 1, 0.8);
  }
};

const paint = (context: Context, width: number, along: Along) => {
  context.fillStyle = "#1c0d0b";
  context.fillRect(0, 0, width, PAVING);

  for (const [index, far] of ROWS.slice(0, -1).entries()) {
    const near = ROWS[index + 1] ?? 1;
    const first = Math.floor((along.from - SLAB * 2) / SLAB);
    const last = Math.ceil((along.from + width + SLAB * 2) / SLAB);

    for (let column = first; column <= last; column += 1) {
      paintSlab(context, column, { far, index, near }, along);
    }
  }

  const haze = context.createLinearGradient(0, 0, 0, NEAR);
  haze.addColorStop(0, "rgb(16 5 5 / 0.5)");
  haze.addColorStop(1, "rgb(16 5 5 / 0)");
  context.fillStyle = haze;
  context.fillRect(0, 0, width, NEAR);
};

const laid = new WeakMap<HTMLCanvasElement, { canvas: HTMLCanvasElement; key: string }>();

/** The stone the fireworks stand on, along a window's foot: seen from a little above, its joints leading away to the page's middle, so that it runs on from one window into the next. */
export const paintPaving = (
  context: Context,
  { along, height, width }: { along: Along; height: number; width: number },
) => {
  const scale = Math.max(1, context.getTransform().a);
  const key = [width, scale, along.from, along.middle].join(",");
  let paving = laid.get(context.canvas);

  if (paving?.key !== key) {
    const canvas = paving?.canvas ?? document.createElement("canvas");
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(PAVING * scale);
    const own = canvas.getContext("2d");
    own?.setTransform(scale, 0, 0, scale, 0, 0);

    if (own) {
      paint(own, width, along);
    }

    paving = { canvas, key };
    laid.set(context.canvas, paving);
  }

  const { canvas } = paving;
  context.drawImage(canvas, 0, height - PAVING, canvas.width / scale, canvas.height / scale);
};

/** The dark under something standing on the paving at the origin, `half` as wide as it is. */
export const paintShadow = (context: Context, half: number, strength = 1) => {
  for (const [grow, alpha] of [
    [7, 0.16],
    [4, 0.24],
    [1.5, 0.34],
  ] as const) {
    context.fillStyle = `rgb(6 1 1 / ${alpha * strength})`;
    context.beginPath();
    context.ellipse(1.5, 0, half + grow, 1.4 + grow * 0.5, 0, 0, Math.PI * 2);
    context.fill();
  }
};
