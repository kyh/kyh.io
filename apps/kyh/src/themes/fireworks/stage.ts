import type { MatchWindow } from "./match-window.ts";
import type { Fix } from "./windows.ts";
import { MATCH_WINDOW } from "#/lib/match-html.ts";
import { createRandom } from "#/lib/random.ts";
import { createAir, isClear, loose, smolder, stepAir, throwSparks } from "./air.ts";
import { createMatchWindow } from "./match-window.ts";
import { paintAir } from "./paint-fire.ts";
import { firesOf, FUSE, paintGround, STRIP } from "./paint-ground.ts";
import { paintShadow } from "./paint-paving.ts";
import { BOX, paintBoxBack, paintBoxFront } from "./paint-props.ts";
import { paintSky } from "./paint-sky.ts";
import { createShow, footOf, isSpent, isUp, lay, light, resize, stepShow } from "./show.ts";
import { createSurface } from "./surface.ts";
import { fixFrom, paneOf } from "./windows.ts";

declare global {
  interface Window {
    /** Called by the match window as it opens (`src/lib/match-html.ts`), for the page that opened it to run it. */
    takeMatch?: (view: Window) => void;
  }
}

/** How far the matchbox's middle is from the page's right edge. */
export const BOX_IN = 48;

const APART = 24;
const BARS = 58;
const DROP = 150;
const SETTLES_MS = 110;
const SLACK = 90;
const AGAIN = 1.4;
const FLOOR = 6;
const BECKON_MS = 5000;
const HOP = 0.7;

interface Setup {
  sky: HTMLCanvasElement;
  ground: HTMLCanvasElement;
  /** Told when the matchbox is there to be pressed, and when it isn't. */
  onBox: (out: boolean) => void;
  /** Told when the browser wouldn't open the other window, and when it since has. */
  onBlocked: (blocked: boolean) => void;
}

const fitTo = (view: Window) => {
  const { height, width } = MATCH_WINDOW;

  if (!view.closed && (view.innerWidth > width + SLACK || view.innerHeight > height + SLACK)) {
    view.resizeTo(
      width + view.outerWidth - view.innerWidth,
      height + view.outerHeight - view.innerHeight,
    );
  }
};

/** Runs the fireworks on the page's two canvases: the sky behind it, and the rack along its foot. */
export const createStage = ({ ground, onBlocked, onBox, sky }: Setup) => {
  const above = createSurface(sky);
  const below = createSurface(ground);
  const seed = Math.floor(Math.random() * 1_000_000) + 1;
  const show = createShow(above.fit().width, above.fit().height, seed);
  const air = createAir(createRandom(seed + 1));
  const listening = new AbortController();
  const { signal } = listening;
  let frame = 0;
  let clock: Window = window;
  let hop = 0;
  let beckoning = 0;
  let last = performance.now();
  let fix: Fix | null = null;
  let from: "left" | "none" | "right" = "left";
  let other: MatchWindow | null = null;
  let boxed = false;
  let box = 0;
  let near = false;
  let peek = 0;
  let ended = 0;
  let stopped = false;

  const showBox = () => {
    const unlit = show.phase === "ready" && from === "none";
    const out = other ? unlit && document.hasFocus() : unlit || show.phase === "over";

    if (out !== boxed) {
      boxed = out;
      onBox(out);
    }
  };

  const step = (seconds: number) => {
    for (const { climb, tube } of stepShow(show, seconds)) {
      const small = tube.kind === "cake";

      throwSparks(air, {
        count: small ? 12 : 30,
        pace: small ? 260 : 460,
        spread: 0.4,
        up: tube.tilt,
        x: climb.fromX,
        y: climb.fromY,
      });
      loose(air, climb.fromX, climb.fromY, small ? 0.8 : 1.5);

      if (!small) {
        loose(air, climb.fromX, climb.fromY - 6, 1.1);
      }
    }

    for (const { fierce, x, y } of firesOf(show)) {
      smolder(air, x, y, seconds, fierce);
    }

    if (show.phase === "ready" && from !== "none") {
      light(show, from === "left" ? 0 : show.width);
      from = "none";
    }

    ended = show.phase === "over" ? ended + seconds : 0;

    if (other && ended > AGAIN) {
      lay(show);
      other.reset();
    }

    stepAir(air, seconds, show.height - FUSE + 2);
    showBox();
    box += ((boxed ? 1 : 0) - box) * Math.min(1, seconds * 7);
    peek += ((near && boxed ? 1 : 0) - peek) * Math.min(1, seconds * 12);
    hop = Math.max(0, hop - seconds / HOP);
    other?.step(seconds);
  };

  const paintBox = (context: CanvasRenderingContext2D) => {
    if (box > 0.01) {
      const { height, width } = show;
      context.save();
      context.translate(width - BOX_IN, height - FLOOR);
      context.scale(box, box);
      paintShadow(context, BOX.width / 2 + 3);
      context.translate(0, -peek * 3);
      const up = Math.sin(hop * Math.PI) * 9 + peek * 6;
      paintBoxBack(context, up);
      paintBoxFront(context);
      context.restore();
    }
  };

  const draw = () => {
    above.wipe();

    if (isUp(show)) {
      above.draw((context) => {
        paintSky(context, show);
      });
    }

    below.wipe();
    below.draw(
      (context) => {
        paintGround(context, show, {
          lamps: [{ fierce: 0.95 * box, x: show.width - BOX_IN, y: show.height - 42 }],
          stand: paintBox,
        });
        paintAir(context, air);
      },
      { top: STRIP - show.height },
    );
    other?.draw();
  };

  const isStill = () =>
    !other &&
    !isUp(show) &&
    isClear(air) &&
    hop === 0 &&
    (show.phase === "over" || (show.phase === "ready" && from === "none")) &&
    Math.abs((boxed ? 1 : 0) - box) < 0.005 &&
    Math.abs((near && boxed ? 1 : 0) - peek) < 0.01;

  const rest = () => {
    clock.cancelAnimationFrame(frame);
    frame = 0;
  };

  const queue = () => {
    clock = document.hidden && other ? other.view : window;
    frame = clock.requestAnimationFrame(tick);
  };

  const tick = () => {
    const now = performance.now();
    const seconds = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    frame = 0;
    step(seconds);
    draw();

    if (!isStill()) {
      queue();
    } else if (boxed) {
      window.clearTimeout(beckoning);
      beckoning = window.setTimeout(beckon, BECKON_MS);
    }
  };

  const wake = () => {
    if (frame === 0 && !stopped && (!document.hidden || other)) {
      last = performance.now();
      queue();
    }
  };

  const smoke = () => {
    const spent = show.tubes.filter(isSpent);
    const tube = spent[Math.floor(Math.random() * spent.length)];

    if (tube) {
      const y = show.height - footOf(tube) - tube.height;
      loose(air, tube.x + Math.sin(tube.tilt) * tube.height, y, 0.7);
      loose(air, tube.x + Math.sin(tube.tilt) * tube.height, y - 5, 0.9);
    }
  };

  const beckon = () => {
    hop = 1;
    smoke();
    wake();
  };

  const fit = () => {
    const { height, width } = above.fit();
    below.fit();

    if (width !== show.width || height !== show.height) {
      resize(show, width, height);
    }

    draw();
    wake();
  };

  const lightHere = () => {
    from = "right";
    wake();
  };

  const open = () => {
    const page = paneOf(window, fix);
    const { height, width } = MATCH_WINDOW;
    const left = Math.round(page.left + page.width + APART);
    const top = Math.round(page.top + page.height - height - BARS - DROP);
    window.takeMatch = (view) => {
      other?.close();
      other = createMatchWindow(view, {
        fix: () => fix,
        onClose: () => {
          rest();
          other = null;
          wake();
        },
        onCross: (x) => {
          light(show, x);
        },
        show,
      });
      wake();
    };

    const view = window.open(
      new URL("/match#take-a-match", location.href),
      "_blank",
      `popup,width=${width},height=${height},left=${left},top=${top}`,
    );

    onBlocked(!view);

    if (view) {
      window.setTimeout(() => {
        fitTo(view);
      }, SETTLES_MS);
    }

    return view !== null;
  };

  const press = () => {
    if (other?.isOpen() === true) {
      other.focus();

      return;
    }

    other = null;
    const touch = matchMedia("(hover: none) and (pointer: coarse)").matches;

    if (!touch && !open()) {
      return;
    }

    if (show.phase === "over") {
      lay(show);
    }

    if (touch) {
      lightHere();
    }

    wake();
  };

  const hover = (over: boolean) => {
    near = over;
    wake();
  };

  const stop = () => {
    stopped = true;
    rest();
    window.clearTimeout(beckoning);
    observer.disconnect();
    listening.abort();
    delete window.takeMatch;
    other?.close();
  };

  const observer = new ResizeObserver(fit);
  observer.observe(sky);
  window.addEventListener("resize", fit, { signal });
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.isTrusted && event.buttons === 0) {
        fix = fixFrom(window, event) ?? fix;
      }
    },
    { passive: true, signal },
  );
  window.addEventListener(
    "pagehide",
    () => {
      rest();
      other?.close();
      other = null;
    },
    { signal },
  );
  window.addEventListener("pageshow", wake, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      rest();
      wake();
    },
    { signal },
  );
  wake();

  return { hover, press, stop };
};

export type Stage = ReturnType<typeof createStage>;
