import { FUSE } from "./paint-ground.ts";

const POINTS = 60;

const CURVE = {
  x: [0, 86, 158, 128],
  y: [0, 1, 5, -50],
} as const;

const bezier = ([a, b, c, d]: readonly [number, number, number, number], t: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;

/** The near end of the page's fuse, in the match window: in at its left edge, along its foot, and up to a loose end. */
export const tailIn = (height: number) =>
  Array.from({ length: POINTS + 1 }, (_, index) => ({
    x: bezier(CURVE.x, index / POINTS),
    y: height - FUSE + bezier(CURVE.y, index / POINTS),
  }));

export type Tail = ReturnType<typeof tailIn>;

const HERE = { x: 0, y: 0 } as const;

/** A place along it, 0 where it leaves the window and 1 at its loose end. */
export const alongTail = (tail: Tail, share: number) =>
  tail[Math.round(Math.min(1, Math.max(0, share)) * (tail.length - 1))] ?? HERE;

/** The place along it nearest a point, and how far off that is. */
export const nearestOn = (tail: Tail, { x, y }: { x: number; y: number }) => {
  let nearest = { far: Infinity, share: 1 };

  for (const [index, at] of tail.entries()) {
    const far = Math.hypot(at.x - x, at.y - y);

    if (far < nearest.far) {
      nearest = { far, share: index / (tail.length - 1) };
    }
  }

  return nearest;
};

/** A stretch of it, to be drawn. */
export const partOf = (tail: Tail, from: number, to: number) => {
  const last = tail.length - 1;
  const part = new Path2D();

  for (const { x, y } of tail.slice(Math.floor(from * last), Math.ceil(to * last) + 1)) {
    part.lineTo(x, y);
  }

  return part;
};

export const lengthOf = (tail: Tail) => {
  let length = 0;

  for (const [index, { x, y }] of tail.entries()) {
    const before = tail[index - 1];
    length += before ? Math.hypot(x - before.x, y - before.y) : 0;
  }

  return length;
};
