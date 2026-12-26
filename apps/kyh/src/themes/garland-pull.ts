import type { Strand } from "./strand.ts";
import { createStrand, drag, grab, isBusy, release, step, STEP_MS } from "./strand.ts";

const SETTLE_MS = 2600;
const SETTLE_REDUCED_MS = 480;
const MOST_OWED_MS = 50;
const ABOVE_FLOOR = 34;
const SOFT_STEP = 4;
const SOFT_EVERY = 3;

const fixed = (value: number) => Math.round(value * 10) / 10;

const cordOf = (strand: Strand) => {
  const { knots } = strand;
  const [first] = knots;

  if (!first) {
    return "";
  }

  let d = `M${fixed(first.x)} ${fixed(first.y)}Q`;

  for (let index = 1; index < knots.length - 1; index += 1) {
    const knot = knots[index];
    const next = knots[index + 1];

    if (knot && next) {
      d += `${fixed(knot.x)} ${fixed(knot.y)} ${fixed((knot.x + next.x) / 2)} ${fixed((knot.y + next.y) / 2)} `;
    }
  }

  const last = knots.at(-1);

  return last ? `${d}L${fixed(last.x)} ${fixed(last.y)}` : d;
};

const groupBy = (elements: Iterable<Element>, key: string) => {
  const groups = new Map<number, Element[]>();

  for (const element of elements) {
    const index = Number(element.getAttribute(key));
    groups.set(index, [...(groups.get(index) ?? []), element]);
  }

  return groups;
};

/**
 * The strand under a hand (`strand.ts`), drawn onto the garland's own SVG: its
 * cord redrawn and each bulb's every layer moved as the wire moves, a frame at
 * a time while anything's moving, and not at all once it's still.
 */
export const createPull = (root: HTMLElement) => {
  const plane = root.querySelector("[data-strand]");
  const cords = [...root.querySelectorAll("[data-cord]")];
  const bulbs = groupBy(root.querySelectorAll(".theme-garland-lights [data-bulb]"), "data-bulb");

  const pools = groupBy(
    root.querySelectorAll(
      ":is(.theme-garland-glow, .theme-garland-spill, .theme-garland-tint) [data-bulb]",
    ),
    "data-bulb",
  );

  const poolsAt = new Map<number, { x: number; y: number }>();

  let frames = 0;

  const hooks = groupBy(root.querySelectorAll("[data-hook]"), "data-hook");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const drawn = new Map<Element, string>();
  let strand: Strand | null = null;
  let frame = 0;
  let until = 0;
  let clock = 0;

  const toPlane = (clientX: number, clientY: number) => {
    const box = plane?.getBoundingClientRect();
    const width = plane instanceof SVGSVGElement ? plane.width.baseVal.value : 0;
    const scale = box && width > 0 ? box.width / width : 1;

    return { x: (clientX - (box?.left ?? 0)) / scale, y: (clientY - (box?.top ?? 0)) / scale };
  };

  const measured = () => {
    const corner = toPlane(document.documentElement.clientWidth, innerHeight);
    const floor = corner.y - ABOVE_FLOOR;
    strand ??= createStrand({ floor, reduced, width: corner.x });
    strand.floor = floor;
    strand.width = corner.x;

    return strand;
  };

  const set = (element: Element, name: string, value: string) => {
    if (drawn.get(element) !== value) {
      drawn.set(element, value);
      element.setAttribute(name, value);
    }
  };

  const drawPools = (now: Strand, settled: boolean) => {
    for (const [index, swing] of now.swings.entries()) {
      const knot = now.knots[swing.knot];
      const was = poolsAt.get(index);
      const moved = was && knot ? Math.hypot(knot.x - was.x, knot.y - was.y) : Infinity;

      if (knot && moved > (settled ? 0.5 : SOFT_STEP)) {
        poolsAt.set(index, { x: knot.x, y: knot.y });

        for (const element of pools.get(index) ?? []) {
          set(element, "transform", `translate(${Math.round(knot.x)} ${Math.round(knot.y)})`);
        }
      }
    }
  };

  const draw = (now: Strand, settled: boolean) => {
    const cord = cordOf(now);

    for (const path of cords) {
      set(path, "d", cord);
    }

    for (const [index, swing] of now.swings.entries()) {
      const knot = now.knots[swing.knot];

      if (knot) {
        const place = `translate(${fixed(knot.x)} ${fixed(knot.y)}) rotate(${fixed(swing.angle)})`;

        for (const element of bulbs.get(index) ?? []) {
          set(element, "transform", place);
        }
      }
    }

    for (const [index, hook] of now.hooks.entries()) {
      for (const element of hooks.get(index) ?? []) {
        element.toggleAttribute("data-loose", hook.loose);
        element.toggleAttribute("data-target", now.target === hook);
      }
    }

    root.toggleAttribute("data-pulling", now.grab !== null);
    frames += 1;

    if (settled || frames % SOFT_EVERY === 0) {
      drawPools(now, settled);
    }
  };

  const tick = (time: number) => {
    const now = strand;

    if (!now) {
      frame = 0;

      return;
    }

    clock = Math.max(clock, time - MOST_OWED_MS);

    while (clock + STEP_MS <= time) {
      step(now, clock);
      clock += STEP_MS;
    }

    const going = time < until || isBusy(now);
    draw(now, !going);
    frame = going ? requestAnimationFrame(tick) : 0;
  };

  const wake = () => {
    until = performance.now() + (reduced ? SETTLE_REDUCED_MS : SETTLE_MS);

    if (frame === 0) {
      clock = performance.now() - STEP_MS;
      frame = requestAnimationFrame(tick);
    }
  };

  const press = (event: PointerEvent) => {
    const target = event.target instanceof SVGElement ? event.target : null;
    const now = measured();
    const at = toPlane(event.clientX, event.clientY);
    const bulb = target?.dataset.grabBulb;

    if (!target || !grab(now, at.x, at.y, bulb === undefined ? null : Number(bulb))) {
      return;
    }

    target.setPointerCapture(event.pointerId);

    const move = (moved: PointerEvent) => {
      if (moved.pointerId === event.pointerId) {
        const to = toPlane(moved.clientX, moved.clientY);
        drag(now, to.x, to.y, performance.now());
        wake();
      }
    };

    const letGo = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("lostpointercapture", letGo);
      release(now);
      wake();
    };

    target.addEventListener("pointermove", move);
    target.addEventListener("lostpointercapture", letGo);
    wake();
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  return { press, stop };
};

export type Pull = ReturnType<typeof createPull>;
