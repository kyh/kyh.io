import type { Match } from "./match.ts";
import type { Show } from "./show.ts";
import type { Fix } from "./windows.ts";
import { MATCH_WINDOW } from "#/lib/match-html.ts";
import { createRandom } from "#/lib/random.ts";
import { createAir, loose, smolder, stepAir, throwSparks } from "./air.ts";
import {
  createMatch,
  drop,
  gripOf,
  handFor,
  headOf,
  HELD,
  putBack,
  stepMatch,
  take,
} from "./match.ts";
import { createMooring } from "./mooring.ts";
import { FUSE } from "./paint-ground.ts";
import { paintScene } from "./paint-match.ts";
import { BOX, STICK } from "./paint-props.ts";
import { paintSky } from "./paint-sky.ts";
import { flamesOf, paceOf } from "./show.ts";
import { createSurface } from "./surface.ts";
import { alongTail, lengthOf, nearestOn, tailIn } from "./tail.ts";
import { across } from "./windows.ts";

const BOX_X = 238;
const FLOOR = 6;
const GLOWS = 130;
const MATCH_X = 2;
const TOUCH = 22;
const ALIGHT = 0.3;
const CATCH = 0.14;
const MOVED = 6;
const RELAY = 0.9;
const GRIP = { above: 84, half: 37 } as const;
const LIFT = { over: 0.7, seconds: 0.4, waits: 0.6, x: -8, y: -52 } as const;
const HOLDS = 1.6;
const GIVES_UP = 2.6;
const DIM = 0.25;
const HOP = 2;
const GONE = 1.3;
const OUT = 0.45;
const BECKONS = 4;
const BECKONING = 0.3;

const SAYS = {
  away: { hash: "come-closer", title: "A little closer…" },
  burning: { hash: "stand-back", title: "Stand back." },
  idle: { hash: "take-a-match", title: "Take a match." },
  beyond: { hash: "bring-the-page-up", title: "Bring the page up a little." },
  over: { hash: "happy-new-year", title: "Happy new year." },
  struck: { hash: "light-the-fuse", title: "Light the fuse." },
} as const;

interface Point {
  x: number;
  y: number;
}

interface Hosted {
  show: Show;
  /** Where the page is on screen, as its own pointer told it. */
  fix: () => Fix | null;
  /** Told when the fire runs into the page, and where along the page's fuse. */
  onCross: (x: number) => void;
  onClose: () => void;
}

/** One go at lighting the fuse: `act` is seconds into it going by itself (for a click or a key), null while a hand does it, or nobody. */
export interface Try {
  act: number | null;
  /** How much of the fuse is behind the fire that's heading for the page, from its loose end. */
  burnt: number;
  caught: boolean;
  crossed: boolean;
  grown: number;
  hand: Point | null;
  /** How bright the box and the fuse's end are lit, to be found by, 0 to 1. */
  lamp: number;
  match: Match;
  near: boolean;
  /** Where the stretch towards the loose end begins that hasn't burnt yet; 1 once it all has. */
  spared: number;
  touching: number;
}

const freshTry = (rest: Point) => {
  const fresh: Try = {
    act: null,
    burnt: 0,
    caught: false,
    crossed: false,
    grown: 0,
    hand: null,
    lamp: 0,
    match: createMatch(rest),
    near: false,
    spared: 1,
    touching: 0,
  };

  return fresh;
};

const ease = (share: number) => {
  const t = Math.min(1, Math.max(0, share));

  return t * t * (3 - 2 * t);
};

/**
 * The other window: a matchbox, and the near end of the page's fuse. Take a
 * match (it strikes as it leaves the box) and hold it to the fuse, and the
 * fire runs out of this window's left edge and in at the page's right one.
 * The page runs it whole, on the page's clock, so there's one sky across both.
 */
export const createMatchWindow = (view: Window, { fix, onClose, onCross, show }: Hosted) => {
  const { document: page } = view;
  const canvas = page.querySelector("canvas");
  const button = page.querySelector("button");
  const status = page.querySelector("p");
  const surface = canvas ? createSurface(canvas, view) : null;
  const mooring = createMooring(view, fix);
  const air = createAir(createRandom(Math.floor(Math.random() * 1_000_000) + 1));
  const listening = new AbortController();
  const { signal } = listening;
  let time = 0;
  let said = "";
  let night = "";

  const sized = () => surface?.fit() ?? MATCH_WINDOW;

  const restAt = () => ({
    x: BOX_X + MATCH_X,
    y: sized().height - FLOOR - BOX.height - BOX.stand - 9 + STICK,
  });

  let now = freshTry(restAt());

  const say = ({ hash, title }: (typeof SAYS)[keyof typeof SAYS]) => {
    if (said !== hash) {
      said = hash;
      page.title = title;
      view.history.replaceState(null, "", `#${hash}`);

      if (status) {
        status.textContent = title;
      }
    }
  };

  const tell = () => {
    if (now.crossed) {
      say(show.phase === "over" ? SAYS.over : SAYS.burning);
    } else if (!mooring.isMet()) {
      say(mooring.isOutOfReach() ? SAYS.beyond : SAYS.away);
    } else if (now.caught) {
      say(SAYS.burning);
    } else {
      say(now.match.state === "held" && now.match.lit !== null ? SAYS.struck : SAYS.idle);
    }
  };

  const reset = () => {
    now = freshTry(restAt());
  };

  const letGo = () => {
    now.hand = null;
    now.act = null;
    delete page.body.dataset.holding;

    if (!putBack(now.match) && now.match.state === "held") {
      drop(now.match);
    }
  };

  const pickUp = (at: Point) => {
    if (now.match.state === "boxed" && !now.caught) {
      take(now.match, at);
      now.hand = at;
      page.body.dataset.holding = "";
    }
  };

  const handAt = (seconds: number) => {
    const end = alongTail(tailIn(sized().height), 1);
    const rest = restAt();
    const touch = handFor({ x: end.x + 5, y: end.y + 3 });
    const out = ease(seconds / LIFT.seconds);
    const over = ease((seconds - LIFT.waits) / LIFT.over);
    const x = rest.x - HELD.x + LIFT.x * out;
    const y = rest.y - HELD.y + LIFT.y * out;

    return {
      x: x + (touch.x - x) * over,
      y: y + (touch.y - y) * over - Math.sin(over * Math.PI) * 14,
    };
  };

  const nearBox = ({ type }: Event) => {
    now.near = type === "pointerenter" || type === "focus";
  };

  const listenToBox = (box: HTMLButtonElement) => {
    let from: Point | null = null;

    box.addEventListener("pointerenter", nearBox, { signal });
    box.addEventListener("pointerleave", nearBox, { signal });
    box.addEventListener("focus", nearBox, { signal });
    box.addEventListener("blur", nearBox, { signal });
    box.addEventListener(
      "pointerdown",
      (event) => {
        event.stopPropagation();

        if (event.button === 0) {
          box.setPointerCapture(event.pointerId);
          from = { x: event.clientX, y: event.clientY };
        }
      },
      { signal },
    );

    box.addEventListener(
      "pointermove",
      (event) => {
        const at = { x: event.clientX, y: event.clientY };

        if (from && !now.hand && Math.hypot(at.x - from.x, at.y - from.y) > MOVED) {
          pickUp(at);
        }

        if (now.hand && now.act === null) {
          now.hand = at;
        }
      },
      { signal },
    );

    box.addEventListener(
      "lostpointercapture",
      () => {
        from = null;

        if (now.act === null) {
          letGo();
        }
      },
      { signal },
    );

    box.addEventListener(
      "click",
      () => {
        if (now.match.state !== "boxed" || now.caught) {
          return;
        }

        if (mooring.isMet()) {
          pickUp(handAt(0));
          now.act = 0;
        } else {
          now.match.peek = HOP;
        }
      },
      { signal },
    );
  };

  const listen = () => {
    if (button) {
      listenToBox(button);
    }

    const { body } = page;

    body.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button === 0) {
          body.setPointerCapture(event.pointerId);
          mooring.take(event);
        }
      },
      { signal },
    );
    body.addEventListener("pointermove", mooring.carry, { signal });
    body.addEventListener("lostpointercapture", mooring.letGo, { signal });
    view.addEventListener(
      "pagehide",
      () => {
        listening.abort();
        onClose();
      },
      { signal },
    );
  };

  const stepMatchIn = (seconds: number) => {
    const { hand, match } = now;
    const near = now.near || time % BECKONS < BECKONING;
    const { height } = sized();
    const rest = restAt();

    const dry = !mooring.isMet();

    if (stepMatch(match, { dry, floor: height - FLOOR - 1, hand, near, rest, seconds })) {
      const head = headOf(match);
      throwSparks(air, { count: 34, pace: 230, spread: 1.4, up: 0.3, ...head });
      loose(air, head.x, head.y, 0.8);
    }

    if (match.state === "dropped" && match.since > OUT && match.flame > 0.05) {
      const head = headOf(match);
      loose(air, head.x, head.y, 0.5);
    }

    if (match.state === "dropped" && match.since > GONE && !now.caught) {
      now.match = createMatch(rest);
    }
  };

  const touchFuse = (seconds: number) => {
    const { match } = now;
    const tail = tailIn(sized().height);
    const byHead = nearestOn(tail, headOf(match));
    const byGrip = nearestOn(tail, gripOf(match));
    const { far, share } = byHead.far < byGrip.far ? byHead : byGrip;
    const close = match.flame > ALIGHT && mooring.isMet() && far < TOUCH;
    now.touching = close ? now.touching + seconds : 0;

    if (now.touching > CATCH) {
      now.caught = true;
      now.burnt = 1 - share;
      now.spared = share;
      throwSparks(air, { count: 26, pace: 260, spread: 3, ...alongTail(tail, share) });
    }
  };

  const burnt = (seconds: number) =>
    (seconds * paceOf(show.width) * 1.25) / lengthOf(tailIn(sized().height));

  const burnLoose = (seconds: number) => {
    if (now.spared < 1) {
      now.spared = Math.min(1, now.spared + burnt(seconds));
      const head = alongTail(tailIn(sized().height), now.spared);
      smolder(air, head.x, head.y, seconds, 0.7);
    }
  };

  const burnFuse = (seconds: number) => {
    const tail = tailIn(sized().height);
    now.burnt = Math.min(1, now.burnt + burnt(seconds));
    const head = alongTail(tail, 1 - now.burnt);
    smolder(air, head.x, head.y, seconds, now.burnt < 1 ? 1 : 0.45);

    if (now.burnt === 1 && show.phase === "ready" && mooring.isMet()) {
      now.crossed = true;
      onCross(mooring.crossing());
    }
  };

  const step = (seconds: number) => {
    time += seconds;
    now.grown = Math.min(1, now.grown + seconds / RELAY);

    if (now.act !== null) {
      now.act += seconds;
      now.hand = handAt(now.act);

      if (now.match.dud || now.act > (now.caught ? HOLDS : GIVES_UP)) {
        letGo();
      }
    }

    stepMatchIn(seconds);

    if (!now.caught) {
      touchFuse(seconds);
    } else if (now.crossed) {
      now.burnt = Math.min(2, now.burnt + seconds);
    } else {
      burnFuse(seconds);
    }

    burnLoose(seconds);

    const ready = mooring.isMet() ? 1 : DIM;
    const lamp = now.caught ? 0 : ready;
    now.lamp += (lamp - now.lamp) * Math.min(1, seconds * 4);

    stepAir(air, seconds, sized().height - FUSE + 2);
    mooring.step(performance.now());
    tell();
  };

  const setNight = (at: Point & { height: number; width: number }) => {
    const where = {
      "--night-h": `${Math.round(at.height * 1.5)}px`,
      "--night-w": `${Math.round(at.width * 1.5)}px`,
      "--night-x": `${Math.round(at.x)}px`,
      "--night-y": `${Math.round(at.y + at.height * 0.2)}px`,
    };

    const placed = Object.values(where).join(" ");

    if (night !== placed) {
      night = placed;

      for (const [name, value] of Object.entries(where)) {
        page.documentElement.style.setProperty(name, value);
      }
    }
  };

  const draw = () => {
    if (!surface || view.closed) {
      return;
    }

    const { height, width } = surface.fit();
    surface.wipe();
    let beside: number[] = [];
    let from = show.width;

    if (mooring.isTold()) {
      const { match, page: theirs } = mooring.panes();
      const { x, y } = across(theirs, match, 0, 0);
      from = -x;
      beside = flamesOf(show)
        .map((at) => across(theirs, match, at, 0).x)
        .filter((at) => at < 0 && at > -GLOWS);
      setNight({ height: theirs.height / match.zoom, width: theirs.width / match.zoom, x, y });

      surface.draw(
        (context) => {
          paintSky(context, show);
        },
        { left: x, top: y, zoom: theirs.zoom / match.zoom },
      );
    }

    surface.draw((context) => {
      paintScene(context, {
        air,
        along: { from, middle: show.width / 2 },
        beside,
        box: { x: BOX_X, y: height - FLOOR },
        burning: now.caught && !now.crossed,
        burnt: now.burnt,
        grown: now.grown,
        height,
        lamp: now.lamp,
        match: now.match,
        show,
        spared: now.spared,
        tail: tailIn(height),
        time,
        width,
      });
    });

    if (button) {
      button.style.left = `${BOX_X - GRIP.half}px`;
      button.style.top = `${height - GRIP.above}px`;
    }
  };

  const close = () => {
    listening.abort();
    view.close();
  };

  const focus = () => {
    view.focus();
  };

  const colors = getComputedStyle(document.documentElement);

  for (const name of ["--colors-gray900", "--colors-gray1000"]) {
    page.documentElement.style.setProperty(name, colors.getPropertyValue(name));
  }

  listen();

  const isOpen = () => !view.closed;

  return { close, draw, focus, isOpen, reset, step, view };
};

export type MatchWindow = ReturnType<typeof createMatchWindow>;
