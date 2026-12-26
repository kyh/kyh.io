import type { Rgb } from "./shells.ts";

const GLOW = 128;
const PUFF = 160;

export const WARM = { b: 70, g: 150, r: 255 } as const satisfies Rgb;
export const EMBER = { b: 22, g: 62, r: 255 } as const satisfies Rgb;
export const HOT = { b: 214, g: 244, r: 255 } as const satisfies Rgb;

export const css = ({ b, g, r }: Rgb, alpha = 1) => `rgb(${r} ${g} ${b} / ${alpha})`;

export const mix = (from: Rgb, to: Rgb, share: number) => {
  const t = Math.min(1, Math.max(0, share));

  return {
    b: Math.round(from.b + (to.b - from.b) * t),
    g: Math.round(from.g + (to.g - from.g) * t),
    r: Math.round(from.r + (to.r - from.r) * t),
  } satisfies Rgb;
};

const canvasOf = (size: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  return canvas;
};

const glows = new Map<string, HTMLCanvasElement>();

/** A soft round glow in a color, white-hot at its heart if it's something burning; drawn once and stamped from then on. */
export const glowOf = (color: Rgb, hot = false) => {
  const key = `${color.r},${color.g},${color.b},${hot}`;
  const known = glows.get(key);

  if (known) {
    return known;
  }

  const canvas = canvasOf(GLOW);
  const context = canvas.getContext("2d");
  const middle = GLOW / 2;

  if (context) {
    const fall = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
    fall.addColorStop(0, hot ? css(HOT, 1) : css(color, 1));
    fall.addColorStop(hot ? 0.09 : 0.02, hot ? css(mix(HOT, color, 0.4), 0.9) : css(color, 0.94));
    fall.addColorStop(0.2, css(color, hot ? 0.4 : 0.56));
    fall.addColorStop(0.42, css(color, hot ? 0.13 : 0.22));
    fall.addColorStop(0.7, css(color, 0.05));
    fall.addColorStop(1, css(color, 0));
    context.fillStyle = fall;
    context.fillRect(0, 0, GLOW, GLOW);
  }

  glows.set(key, canvas);

  return canvas;
};

const noiseAt = (i: number, j: number) => {
  const value = Math.sin(i * 127.1 + j * 311.7) * 43_758.5453;

  return value - Math.floor(value);
};

const smoothNoise = (x: number, y: number) => {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const u = (x - left) ** 2 * (3 - 2 * (x - left));
  const v = (y - top) ** 2 * (3 - 2 * (y - top));
  const above = noiseAt(left, top) * (1 - u) + noiseAt(left + 1, top) * u;
  const below = noiseAt(left, top + 1) * (1 - u) + noiseAt(left + 1, top + 1) * u;

  return above * (1 - v) + below * v;
};

let puff: HTMLCanvasElement | null = null;

/** A ragged puff of smoke, drawn once. */
export const puffOf = () => {
  if (puff) {
    return puff;
  }

  const canvas = canvasOf(PUFF);
  const context = canvas.getContext("2d");

  if (context) {
    const image = context.createImageData(PUFF, PUFF);

    for (let index = 0; index < PUFF * PUFF; index += 1) {
      const x = index % PUFF;
      const y = Math.floor(index / PUFF);
      const out = Math.hypot(x - PUFF / 2, y - PUFF / 2) / (PUFF / 2);

      const cloud =
        smoothNoise(x / 34, y / 34) * 0.55 +
        smoothNoise(x / 15, y / 15) * 0.3 +
        smoothNoise(x / 7, y / 7) * 0.15;

      const body = Math.max(0, 1 - out) ** 1.3 * Math.max(0, cloud * 1.9 - 0.42);
      image.data.set([196, 178, 172, Math.min(255, body * 255)], index * 4);
    }

    context.putImageData(image, 0, 0);
  }

  puff = canvas;

  return canvas;
};

/** Stamps a glow, or any square picture, centered on a point. */
export const stamp = (
  context: CanvasRenderingContext2D,
  picture: HTMLCanvasElement,
  { alpha, radius, x, y }: { x: number; y: number; radius: number; alpha: number },
) => {
  if (alpha > 0.004 && radius > 0.2) {
    context.globalAlpha = Math.min(1, alpha);
    context.drawImage(picture, x - radius, y - radius, radius * 2, radius * 2);
  }
};
