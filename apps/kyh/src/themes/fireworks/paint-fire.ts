import type { Air } from "./air.ts";
import { css, glowOf, HOT, mix, puffOf, stamp, WARM } from "./light.ts";

const RED_HOT = { b: 18, g: 74, r: 255 } as const;

/** The fuse's own burning point: a hard white heart, a jet of short hot needles about it, and its light on the air. */
export const paintFuseFire = (
  context: CanvasRenderingContext2D,
  { time, x, y }: { x: number; y: number; time: number },
) => {
  const flicker = 0.8 + 0.2 * Math.sin(time * 61) * Math.sin(time * 37 + 1);
  context.globalCompositeOperation = "lighter";
  stamp(context, glowOf(WARM), { alpha: 0.26 * flicker, radius: 120, x, y });
  stamp(context, glowOf(WARM, true), { alpha: 0.9, radius: 24 * flicker, x, y });
  context.strokeStyle = css(HOT);
  context.lineWidth = 0.9;

  for (let index = 0; index < 9; index += 1) {
    const beat = Math.sin(time * (43 + index * 7) + index * 2.4);
    const way = index * 0.7 + Math.sin(time * 19 + index) * 0.6;
    const long = 4 + 9 * Math.abs(beat);
    context.globalAlpha = 0.35 + 0.5 * Math.abs(beat);
    context.beginPath();
    context.moveTo(x + Math.cos(way) * 2, y + Math.sin(way) * 2);
    context.lineTo(x + Math.cos(way) * long, y + Math.sin(way) * long);
    context.stroke();
  }

  stamp(context, glowOf(HOT, true), { alpha: 1, radius: 9, x, y });
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
};

/** What hangs in the air: smoke behind, sparks over it, each a streak the way it's flying, cooling from white to red. */
export const paintAir = (context: CanvasRenderingContext2D, { sparks, wisps }: Air) => {
  for (const { age, life, size, x, y } of wisps) {
    const share = age / life;

    stamp(context, puffOf(), {
      alpha: 0.3 * Math.min(1, share * 6) * (1 - share) ** 1.4,
      radius: (6 + share * 30) * size,
      x,
      y,
    });
  }

  context.globalCompositeOperation = "lighter";
  context.lineCap = "round";

  for (const { age, life, size, vx, vy, x, y } of sparks) {
    const share = age / life;
    context.globalAlpha = 1 - share ** 2;
    context.strokeStyle = css(
      share < 0.35 ? mix(HOT, WARM, share / 0.35) : mix(WARM, RED_HOT, share),
    );
    context.lineWidth = size * (1 - share * 0.5);
    context.beginPath();
    context.moveTo(x - vx * 0.022, y - vy * 0.022);
    context.lineTo(x, y);
    context.stroke();
  }

  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
};

const tongue = (
  context: CanvasRenderingContext2D,
  { high, lean, wide, x, y }: { x: number; y: number; high: number; wide: number; lean: number },
) => {
  context.beginPath();
  context.moveTo(x, y + wide * 0.7);
  context.bezierCurveTo(
    x - wide * 1.25,
    y + wide * 0.4,
    x - wide * 0.9 + lean * 0.3,
    y - high * 0.42,
    x + lean,
    y - high,
  );
  context.bezierCurveTo(
    x + wide * 0.9 + lean * 0.3,
    y - high * 0.42,
    x + wide * 1.25,
    y + wide * 0.4,
    x,
    y + wide * 0.7,
  );
  context.closePath();
};

/** A match's flame: a tongue of orange about a yellow one, blue at its root, leaning away from where it's carried. */
export const paintFlame = (
  context: CanvasRenderingContext2D,
  { lean, size, time, x, y }: { x: number; y: number; size: number; lean: number; time: number },
) => {
  const flicker = 1 + 0.07 * Math.sin(time * 23) + 0.05 * Math.sin(time * 41 + 2);
  const high = 23 * size * flicker;
  const sway = lean * size + Math.sin(time * 9) * 1.1;
  context.globalCompositeOperation = "lighter";
  stamp(context, glowOf(WARM), { alpha: 0.4 * size, radius: 110 * size, x, y: y - high * 0.4 });

  const layers = [
    { alpha: 0.85, color: WARM, deep: RED_HOT, high, wide: 5.4 * size },
    { alpha: 0.95, color: HOT, deep: WARM, high: high * 0.7, wide: 3.5 * size },
  ] as const;

  for (const { alpha, color, deep, high: tall, wide } of layers) {
    const fill = context.createLinearGradient(0, y + wide, 0, y - tall);
    fill.addColorStop(0, css({ b: 255, g: 110, r: 60 }, 0.25));
    fill.addColorStop(0.24, css(color, alpha));
    fill.addColorStop(0.6, css(color, alpha * 0.85));
    fill.addColorStop(1, css(deep, 0.08));
    context.globalAlpha = 1;
    context.fillStyle = fill;
    tongue(context, { high: tall, lean: sway * (tall / high), wide, x, y });
    context.fill();
  }

  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
};
