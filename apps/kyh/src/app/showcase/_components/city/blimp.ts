import type { Token } from "./palette.ts";
import type { Placed, Vec3 } from "./sketch.ts";
import { lantern } from "./decor-props.ts";
import { heart } from "./draw-kit.ts";
import { bunnyEar, santaHat, topHat, wearing, witchHat } from "./hats.ts";
import { paint, RED } from "./palette.ts";
import { ballTriangles, createSketch, extrudeTriangles, face, headedTo, placed } from "./sketch.ts";

const HULL_R = 0.62;
const HULL_RX = 2.6;

const backAt = (x: number) => HULL_R * Math.sqrt(Math.max(0, 1 - (x / (HULL_R * HULL_RX)) ** 2));

const blimpShadowLine = (x: number) => 0.08 + 0.6 * Math.max(0, x - 0.55) ** 2;

/** Something a theme dresses the blimp in, drawn in its frame. */
type Trim = (blimp: Placed) => void;

/** What the blimp's banner says, the colors of its banner, fins and lettering, and what else it wears. */
export interface BlimpLook {
  text: string;
  banner: Token;
  fins: Token;
  lettering: Token;
  /** A hat, or something else it wears. */
  trim?: Trim;
}

/** The site's own blimp, for a day without a theme. */
export const PLAIN_BLIMP: BlimpLook = {
  banner: "accentRed",
  fins: "accentRed",
  lettering: "white",
  text: "KYH.IO",
};

const backLights = (blimp: Placed, colors: readonly Token[]) => {
  const bulbs = 15;
  const wire: Vec3[] = [];

  for (let index = 0; index < bulbs; index += 1) {
    const x = -1.3 + (index / (bulbs - 1)) * 2.6;
    const y = backAt(x);
    wire.push([x, y + 0.015, 0]);
    const token = colors[index % colors.length] ?? "gold";
    blimp.ball({ colors: paint(token), detail: 6, r: 0.045, x, y: y + 0.04, z: 0 });
  }

  blimp.line(wire, "hair");
};

const BROW = 0.5;
const brow: Vec3 = [BROW, backAt(BROW) - 0.06, 0];

export const santaTrim: Trim = (blimp) => {
  santaHat(wearing(blimp, brow, 1, 0.5));
};

export const witchTrim: Trim = (blimp) => {
  witchHat(wearing(blimp, brow, 1, 0.2));
};

/** A top hat in a crown color and a band, its gold buckle facing the camera. */
export const topHatTrim = (crown: Token, band: Token) =>
  ((blimp) => {
    topHat(wearing(blimp, brow, 1, 0.15), crown, band);
  }) satisfies Trim;

/** Bunny ears, side by side and leaning apart, each standing on the back where it is. */
export const bunnyEarTrim: Trim = (blimp) => {
  for (const side of [-1, 1]) {
    const x = BROW + side * 0.13;
    bunnyEar(wearing(blimp, [x, backAt(x) - 0.06, 0], 1, -side * 0.3));
  }
};

/** A heart standing on its back. */
export const heartCrest: Trim = (blimp) => {
  const x = 0.2;
  const size = 0.34;
  blimp.solid(
    extrudeTriangles(
      heart(size),
      { origin: [x, backAt(x) + size * 0.85, -0.05], u: [1, 0, 0], v: [0, 1, 0] },
      [0, 0, 0.1],
      RED,
    ),
  );
};

/** Paper lanterns hung under the hull. */
export const lanterns: Trim = (blimp) => {
  for (const x of [-0.8, 0.8]) {
    const hook = -backAt(x) + 0.02;
    const y = hook - 0.36;
    blimp.line([
      [x, hook, 0],
      [x, y + 0.11, 0],
    ]);
    lantern(blimp, [x, y, 0], 2.6);
  }
};

/** How the blimp's drawn: its look, the theme's lights along its back, and its heading. */
export interface BlimpDress {
  look: BlimpLook;
  lights?: readonly Token[];
  heading: number;
}

export const drawBlimp = (
  { heading, lights, look }: BlimpDress,
  view: Vec3,
  covers: readonly Vec3[],
) => {
  const { banner, fins, lettering, text, trim } = look;
  const blimp = placed(createSketch(view, covers), headedTo(heading));
  const { place, sketch } = blimp;
  blimp.solid(
    ballTriangles({
      colors: paint("white"),
      detail: 28,
      r: HULL_R,
      rx: HULL_RX,
      x: 0,
      y: 0,
      z: 0,
    }).map((triangle) => {
      const x = (triangle.a[0] + triangle.b[0] + triangle.c[0]) / 3;
      const y = (triangle.a[1] + triangle.b[1] + triangle.c[1]) / 3;

      return y < blimpShadowLine(x) ? { ...triangle, colors: paint("whiteShade") } : triangle;
    }),
    "fine",
    70,
  );

  const fin = (points: Vec3[]) => {
    face(sketch, fins, points.map(place), "fine");
  };

  fin([
    [-1.3, 0.1, 0],
    [-1.75, 0.62, 0],
    [-1.95, 0.62, 0],
    [-1.7, 0.05, 0],
  ]);
  fin([
    [-1.3, -0.05, 0.05],
    [-1.75, -0.05, 0.62],
    [-1.95, -0.05, 0.62],
    [-1.7, -0.05, 0.05],
  ]);
  blimp.ball({
    colors: paint("roofGray", "roofGray", "roofGrayShade"),
    detail: 10,
    r: 0.13,
    rx: 2.4,
    x: 0,
    y: -0.66,
    z: 0,
  });
  const width = 2.2;
  const height = 0.46;
  const out = 0.64;
  face(
    sketch,
    banner,
    [
      place([-width / 2, -height / 2, out]),
      place([width / 2, -height / 2, out]),
      place([width / 2, height / 2, out]),
      place([-width / 2, height / 2, out]),
    ],
    "fine",
  );
  sketch.signs.push({
    across: place([width - 0.2, 0, 0]),
    origin: place([-(width / 2 - 0.1), -height / 2 + 0.04, out + 0.012]),
    text,
    token: lettering,
    up: [0, height - 0.08, 0],
  });

  if (lights) {
    backLights(blimp, lights);
  }

  trim?.(blimp);

  return sketch;
};
