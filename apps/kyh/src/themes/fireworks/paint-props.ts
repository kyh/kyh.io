import type { Tube } from "./show.ts";

type Context = CanvasRenderingContext2D;

const PAPER = ["#1c0304", "#7d1013", "#e2382e", "#b01c1c", "#6a0d10", "#2a0506"];
const FOIL = ["#3a2205", "#b47716", "#ffe7a0", "#d09a35", "#7d4f0e", "#3a2205"];
const CARD = ["#2a1c10", "#8f6c44", "#d9b483", "#a9824f", "#5b4027", "#2a1c10"];
const WOOD = ["#8d6636", "#f0d09a", "#c99b5e", "#7b5629"];
const CRIMSON = ["#16030a", "#4c0a1c", "#a81d3c", "#7c1229", "#430817", "#1a030a"];

const WRAPS = [
  [PAPER, FOIL, "#f2c25c", "#a01a1a"],
  [CRIMSON, FOIL, "#f2c25c", "#7c1229"],
  [PAPER, FOIL, "#f2c25c", "#a01a1a"],
  [FOIL, PAPER, "#c4261f", "#ffe7a0"],
] as const;

const ACROSS = [0, 0.16, 0.36, 0.56, 0.82, 1];

const sheen = (context: Context, from: number, to: number, colors: readonly string[]) => {
  const fill = context.createLinearGradient(from, 0, to, 0);

  for (const [index, color] of colors.entries()) {
    fill.addColorStop(ACROSS[index] ?? 1, color);
  }

  return fill;
};

const band = (
  context: Context,
  {
    fill,
    from,
    half,
    to,
  }: { from: number; to: number; half: number; fill: CanvasGradient | string },
) => {
  const bow = half * 0.3;
  context.fillStyle = fill;
  context.beginPath();
  context.moveTo(-half, from);
  context.lineTo(-half, to);
  context.quadraticCurveTo(0, to + bow, half, to);
  context.lineTo(half, from);
  context.quadraticCurveTo(0, from + bow, -half, from);
  context.fill();
};

const mouth = (context: Context, x: number, y: number, half: number) => {
  context.fillStyle = sheen(context, x - half, x + half, CARD);
  context.beginPath();
  context.ellipse(x, y, half, half * 0.3, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#0c0504";
  context.beginPath();
  context.ellipse(x, y + 0.2, half * 0.74, half * 0.2, 0, 0, Math.PI * 2);
  context.fill();
};

const blossom = (context: Context, x: number, y: number, size: number) => {
  context.beginPath();

  for (let petal = 0; petal < 5; petal += 1) {
    const way = (petal / 5) * Math.PI * 2 - Math.PI / 2;
    const cx = x + Math.cos(way) * size * 0.52;
    const cy = y + Math.sin(way) * size * 0.52;
    context.moveTo(cx + size * 0.42, cy);
    context.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
  }

  context.fill();
};

const mortar = (context: Context, { height, width }: Tube) => {
  const half = width / 2;
  const [wrap, trim, seal, heart] = WRAPS[Math.floor(height * 10) % WRAPS.length] ?? WRAPS[0];
  const paper = sheen(context, -half, half, wrap);
  const foil = sheen(context, -half, half, trim);
  band(context, { fill: paper, from: -height, half, to: -half * 0.3 });
  context.strokeStyle = "rgb(0 0 0 / 0.16)";
  context.lineWidth = 0.5;

  for (let y = -height + 9; y < -8; y += 3.2) {
    context.beginPath();
    context.moveTo(-half, y);
    context.quadraticCurveTo(0, y + half * 0.6, half, y - 1.4);
    context.stroke();
  }

  band(context, { fill: foil, from: -height + 3, half, to: -height + 6.5 });
  band(context, { fill: foil, from: -7.5, half, to: -4 });
  context.fillStyle = seal;
  blossom(context, -half * 0.12, -height * 0.62, half * 0.62);
  context.fillStyle = heart;
  context.beginPath();
  context.arc(-half * 0.12, -height * 0.62, half * 0.14, 0, Math.PI * 2);
  context.fill();
  mouth(context, 0, -height, half);
};

const CAKES = [
  {
    edge: "#430709",
    face: "#d3322a",
    left: "#5d0b0e",
    mark: "#f2c25c",
    right: "#a81a1b",
    trim: FOIL,
  },
  {
    edge: "#3a2205",
    face: "#e6b651",
    left: "#7d4f0e",
    mark: "#a01a1a",
    right: "#b47716",
    trim: PAPER,
  },
  {
    edge: "#24040f",
    face: "#9c1b3c",
    left: "#430817",
    mark: "#f2c25c",
    right: "#6f1027",
    trim: FOIL,
  },
] as const;

const cake = (context: Context, { height, width }: Tube) => {
  const { edge, face, left, mark, right, trim } =
    CAKES[Math.floor(height * 10) % CAKES.length] ?? CAKES[0];

  const flowers = width < 33 ? 2 : 3;

  const half = width / 2;
  const top = -height + 3;
  const front = context.createLinearGradient(-half, 0, half, 0);
  front.addColorStop(0, left);
  front.addColorStop(0.28, face);
  front.addColorStop(0.7, right);
  front.addColorStop(1, edge);
  context.fillStyle = "#6f4d2c";
  context.beginPath();
  context.roundRect(-half, -height, width, 7, 1.5);
  context.fill();

  for (let index = 0; index < 5; index += 1) {
    mouth(context, -half + (width / 5) * (index + 0.5), -height + 1.6, width / 11);
  }

  context.fillStyle = front;
  context.beginPath();
  context.roundRect(-half, top, width, -top, [0.5, 0.5, 1.5, 1.5]);
  context.fill();
  context.fillStyle = sheen(context, -half, half, trim);
  context.fillRect(-half, top + 1.6, width, 1.3);
  context.fillRect(-half, -3, width, 1.3);
  context.fillStyle = mark;

  for (let index = 0; index < flowers; index += 1) {
    blossom(context, ((index + 0.5) / flowers - 0.5) * width * 0.86, top / 2, height * 0.15);
  }
};

const SCALE = 3;
const PAD = 6;
const drawn = new WeakMap<Tube, HTMLCanvasElement>();

/** A firework standing on the ground, its foot at the origin; drawn once, then stamped. */
export const paintTube = (context: Context, tube: Tube) => {
  const width = tube.width + PAD * 2;
  const height = tube.height + PAD * 2;
  let canvas = drawn.get(tube);

  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * SCALE);
    canvas.height = Math.ceil(height * SCALE);
    const own = canvas.getContext("2d");
    own?.setTransform(SCALE, 0, 0, SCALE, (width / 2) * SCALE, (height - PAD) * SCALE);

    if (own) {
      (tube.kind === "cake" ? cake : mortar)(own, tube);
    }

    drawn.set(tube, canvas);
  }

  context.drawImage(canvas, -width / 2, -height + PAD, width, height);
};

/** Fuse: twisted hemp about a core of powder, `width` across. */
export const paintCord = (context: Context, path: Path2D, width: number) => {
  context.lineCap = "round";
  context.lineJoin = "round";

  const layers = [
    { color: "#120a06", dash: [], width: width + 1.4 },
    { color: "#a07c50", dash: [], width },
    { color: "#5d4226", dash: [1.1, 2.3], width },
    { color: "rgb(255 234 196 / 0.4)", dash: [1.4, 2], width: width * 0.3 },
  ];

  for (const layer of layers) {
    context.strokeStyle = layer.color;
    context.lineWidth = layer.width;
    context.lineCap = layer.dash.length > 0 ? "butt" : "round";
    context.setLineDash(layer.dash);
    context.stroke(path);
  }

  context.setLineDash([]);
};

/** What fuse leaves once it's burnt: a thread of grey ash, `warm` 1 as the flame leaves it, crumbled at 0 to a scorch on the ground. */
export const paintAsh = (context: Context, path: Path2D, warm: number) => {
  context.lineCap = "butt";

  if (warm === 0) {
    context.strokeStyle = "rgb(6 2 2 / 0.4)";
    context.lineWidth = 3.4;
    context.stroke(path);

    return;
  }

  context.strokeStyle = `rgb(20 14 13 / ${0.8 * warm})`;
  context.lineWidth = 2.6;
  context.setLineDash([9, 1.5, 17, 3, 5, 2]);
  context.stroke(path);
  context.strokeStyle = `rgb(164 148 140 / ${0.5 * warm})`;
  context.lineWidth = 0.9;
  context.setLineDash([3, 2.5, 7, 4, 2, 5]);
  context.stroke(path);
  context.setLineDash([]);
};

export const STICK = 54;

/** A match, its head at the origin and its stick hanging down from it, burnt a share of the way along. */
export const paintMatch = (context: Context, burnt: number, spent: boolean) => {
  const fill = context.createLinearGradient(-1.6, 0, 1.6, 0);

  for (const [index, color] of WOOD.entries()) {
    fill.addColorStop(index / (WOOD.length - 1), color);
  }

  context.fillStyle = fill;
  context.beginPath();
  context.roundRect(-1.5, 0, 3, STICK, 0.6);
  context.fill();
  const char = context.createLinearGradient(0, 0, 0, STICK * burnt + 6);
  char.addColorStop(0, "#0b0706");
  char.addColorStop(0.7, "rgb(20 12 8 / 0.95)");
  char.addColorStop(1, "rgb(60 34 16 / 0)");
  context.fillStyle = char;
  context.fillRect(-1.6, 0, 3.2, STICK * burnt + 6);
  const head = context.createRadialGradient(-1, -1.6, 0.3, 0, 0, 5);
  head.addColorStop(0, spent ? "#4a403c" : "#ff8d78");
  head.addColorStop(0.45, spent ? "#1c1513" : "#d32a22");
  head.addColorStop(1, spent ? "#080504" : "#6d0c0e");
  context.fillStyle = head;
  context.beginPath();
  context.ellipse(0, 0, 2.9, 4.4, 0, 0, Math.PI * 2);
  context.fill();
};

/** The matchbox: how wide, how tall, and how far its matches stand out of it. */
export const BOX = { height: 38, stand: 9, width: 58 } as const;

const REST = [-20, -12.5, -5.4, 9.8, 16.5, 22];

/** The back of the matchbox, a tray of matches, its foot at the origin; the front goes over it, and a match may go between. */
export const paintBoxBack = (context: Context, up = 0) => {
  const half = BOX.width / 2;
  context.fillStyle = "#6f4d2c";
  context.beginPath();
  context.roundRect(-half + 2, -BOX.height - 4, BOX.width - 4, 14, 1);
  context.fill();
  context.fillStyle = "#1a0f09";
  context.fillRect(-half + 4, -BOX.height - 2.6, BOX.width - 8, 8);

  context.save();
  context.beginPath();
  context.rect(-half, -BOX.height * 2, BOX.width, BOX.height * 2 - 8);
  context.clip();

  for (const [index, x] of REST.entries()) {
    context.save();
    context.translate(x, -BOX.height - BOX.stand + (index % 3) * 1.8 - (index === 3 ? up : 0));
    context.rotate((index % 2 === 0 ? 1 : -1) * 0.045);
    paintMatch(context, 0, false);
    context.restore();
  }

  context.restore();
};

/** The front of the matchbox: red paper in a gold border with a plum blossom on it, its striking strip along the foot. */
export const paintBoxFront = (context: Context) => {
  const half = BOX.width / 2;
  const top = -BOX.height;
  const face = context.createLinearGradient(-half, top, half, 0);
  face.addColorStop(0, "#e23c31");
  face.addColorStop(0.5, "#bb2020");
  face.addColorStop(1, "#7a0f12");
  context.fillStyle = face;
  context.beginPath();
  context.roundRect(-half, top, BOX.width, BOX.height, 1.8);
  context.fill();
  context.strokeStyle = "rgb(255 190 160 / 0.45)";
  context.lineWidth = 0.7;
  context.beginPath();
  context.moveTo(-half + 1.5, top + 0.4);
  context.lineTo(half - 1.5, top + 0.4);
  context.stroke();
  context.strokeStyle = "#e9b650";
  context.lineWidth = 0.9;
  context.strokeRect(-half + 3.4, top + 3.4, BOX.width - 6.8, BOX.height - 15);
  context.fillStyle = "#f4c863";
  blossom(context, 0, top + 14.8, 7);
  context.fillStyle = "#b01c1c";
  context.beginPath();
  context.arc(0, top + 14.8, 1.7, 0, Math.PI * 2);
  context.fill();

  for (const side of [-1, 1]) {
    context.fillStyle = "#f4c863";
    context.fillRect(side * 18 - 5, top + 14.3, 10, 0.9);
    context.fillRect(side * 18 - 3, top + 11.4, 6, 0.9);
    context.fillRect(side * 18 - 3, top + 17.2, 6, 0.9);
  }

  context.fillStyle = "#2b1712";
  context.fillRect(-half, -9, BOX.width, 7.4);
  context.fillStyle = "rgb(150 96 74 / 0.5)";

  for (let index = 0; index < 90; index += 1) {
    const x = -half + 1 + ((index * 37.7) % (BOX.width - 2));
    context.fillRect(x, -8.4 + ((index * 5.3) % 6.2), 0.8, 0.6);
  }
};
