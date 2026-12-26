"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import type { Pull } from "./garland-pull.ts";
import type { Bulb } from "./lights.ts";
import { useSvgId } from "#/lib/svg-id.ts";
import { themeOf } from "./index.ts";
import { bulbsOf, COLORS, HOOK, PHASES, SAG, SPAN, SPANS, wirePath } from "./lights.ts";
import { useTheme } from "./store.ts";

const WIRE = wirePath();
const BULBS = bulbsOf();
const WIDTH = SPAN * SPANS;
const HEIGHT = HOOK + SAG + 36;
const GLOW_HEIGHT = HOOK + SAG + 120;
const POOL = 320;
const SPILL_HEIGHT = HOOK + SAG + POOL;
const DRAWS_ITS_OWN = new Set(["/showcase"]);
const PHASE_LIST = Array.from({ length: PHASES }, (_, phase) => phase);
const COLOR_LIST = Array.from({ length: COLORS }, (_, color) => color);
const HOOKS = Array.from({ length: SPANS + 1 }, (_, index) => index * SPAN);

const GLASS_Y = 11;

const GLASS =
  "M0 4.6C-4 4.6-4.6 8.4-3.8 11.3-3.1 14-1.6 16.6-.5 17.2Q0 17.5.5 17.2C1.6 16.6 3.1 14 3.8 11.3 4.6 8.4 4 4.6 0 4.6Z";

const GLINT =
  "M0-11Q.55-.55 0 0-.55-.55 0-11ZM0 11Q.55.55 0 0-.55.55 0 11ZM-11 0Q-.55.55 0 0-.55-.55-11 0ZM11 0Q.55.55 0 0 .55-.55 11 0Z";

const SOCKET = "M-2.6-.6H2.6V4.6Q2.6 5.8 1.4 5.8H-1.4Q-2.6 5.8-2.6 4.6Z";
const SOCKET_RIBS = "M-2.6 1.6H2.6M-2.6 3.4H2.6";

const placeOf = (bulb: Bulb) => `translate(${bulb.x} ${bulb.y}) rotate(${bulb.tilt})`;

const Bulbs = ({
  phase,
  children,
}: {
  phase?: number;
  children: (bulb: Bulb, index: number) => React.ReactNode;
}) =>
  BULBS.map((bulb, index) =>
    phase === undefined || bulb.phase === phase ? (
      <g
        key={bulb.x}
        transform={placeOf(bulb)}
        className="light"
        data-color={bulb.color}
        data-bulb={index}
      >
        {children(bulb, index)}
      </g>
    ) : null,
  );

const Layer = ({
  children,
  phase,
  height = HEIGHT,
  strand,
}: {
  children: React.ReactNode;
  phase?: number;
  height?: number;
  strand?: boolean;
}) => (
  <svg
    width={WIDTH}
    height={height}
    viewBox={`0 0 ${WIDTH} ${height}`}
    className="theme-garland-layer"
    data-phase={phase}
    data-strand={strand}
  >
    {children}
  </svg>
);

const Falloffs = ({
  id,
  stops,
}: {
  id: string;
  stops: readonly (readonly [number, number, string])[];
}) =>
  COLOR_LIST.map((color) => (
    <radialGradient key={color} id={`${id}-${color}`}>
      {stops.map(([offset, opacity, className]) => (
        <stop
          key={offset}
          offset={offset}
          stopOpacity={opacity}
          className={className}
          data-color={color}
        />
      ))}
    </radialGradient>
  ));

const Pool = ({ id, bulb }: { id: string; bulb: Bulb }) => (
  <circle cy={GLASS_Y} r={POOL} fill={`url(#${id}-pool-${bulb.color})`} />
);

const LitGlass = ({ id, bulb }: { id: string; bulb: Bulb }) => (
  <>
    <circle cy={GLASS_Y} r={17} fill={`url(#${id}-halo-${bulb.color})`} />
    <path d={GLASS} fill={`url(#${id}-glass-${bulb.color})`} />
    <path d={GLASS} className="light-rim" />
    {bulb.glint && (
      <path
        d={GLINT}
        transform={`translate(0 ${GLASS_Y}) rotate(${-bulb.tilt})`}
        className="light-glint"
      />
    )}
  </>
);

const usePausedOffscreen = (garland: React.RefObject<HTMLDivElement | null>, shown: boolean) => {
  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const element = garland.current;

    if (shown && element) {
      const observer = new IntersectionObserver(([entry]) => {
        element.toggleAttribute("data-offscreen", entry?.isIntersecting === false);
      });

      observer.observe(element);

      cleanup = () => {
        observer.disconnect();
      };
    }

    return cleanup;
  }, [garland, shown]);
};

const isGrip = (target: EventTarget | null) =>
  target instanceof Element && target.closest("[data-grab], [data-grab-bulb]") !== null;

const loadPull = async (root: HTMLElement) => {
  const { createPull } = await import("./garland-pull.ts");

  return createPull(root);
};

const stopPull = async (pending: Promise<Pull | null> | null) => {
  const loaded = await pending;
  loaded?.stop();
};

const useStrandPull = (garland: React.RefObject<HTMLDivElement | null>, shown: boolean) => {
  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const element = garland.current;

    if (shown && element) {
      let pull: Promise<Pull | null> | null = null;

      const held = new Set<number>();

      const load = async () => {
        pull ??= loadPull(element).catch(() => null);

        return await pull;
      };

      const pressOnceLoaded = async (event: PointerEvent) => {
        const loaded = await load();

        if (loaded && held.has(event.pointerId)) {
          loaded.press(event);
        }
      };

      const over = (event: PointerEvent) => {
        if (isGrip(event.target)) {
          void load();
        }
      };

      const down = (event: PointerEvent) => {
        if (isGrip(event.target)) {
          event.preventDefault();
          held.add(event.pointerId);
          void pressOnceLoaded(event);
        }
      };

      const up = (event: PointerEvent) => {
        held.delete(event.pointerId);
      };

      element.addEventListener("pointerover", over);
      element.addEventListener("pointerdown", down);
      addEventListener("pointerup", up, true);
      addEventListener("pointercancel", up, true);

      cleanup = () => {
        element.removeEventListener("pointerover", over);
        element.removeEventListener("pointerdown", down);
        removeEventListener("pointerup", up, true);
        removeEventListener("pointercancel", up, true);
        void stopPull(pull);
      };
    }

    return cleanup;
  }, [garland, shown]);
};

export const ThemeGarland = () => {
  const { garland } = themeOf(useTheme());
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const id = useSvgId("garland");
  const shown = garland !== null && !DRAWS_ITS_OWN.has(pathname);
  usePausedOffscreen(ref, shown);
  useStrandPull(ref, shown);

  if (!shown) {
    return null;
  }

  return (
    <div
      ref={ref}
      className="theme-garland"
      data-garland={garland}
      style={{ height: SPILL_HEIGHT }}
      aria-hidden="true"
    >
      <div className="theme-garland-glow" style={{ height: GLOW_HEIGHT }}>
        <Layer height={GLOW_HEIGHT}>
          <defs>
            <Falloffs
              id={`${id}-glow`}
              stops={[
                [0, 1, "light-stop"],
                [0.18, 0.55, "light-stop"],
                [0.5, 0.16, "light-stop"],
                [1, 0, "light-stop"],
              ]}
            />
          </defs>
          <Bulbs>
            {(bulb) => (
              <ellipse cy={GLASS_Y + 6} rx={36} ry={44} fill={`url(#${id}-glow-${bulb.color})`} />
            )}
          </Bulbs>
        </Layer>
      </div>
      <div className="theme-garland-spill" style={{ height: SPILL_HEIGHT }}>
        <Layer height={SPILL_HEIGHT}>
          <defs>
            <Falloffs
              id={`${id}-pool`}
              stops={[
                [0, 0.85, "light-stop-hot"],
                [0.14, 0.75, "light-stop"],
                [0.42, 0.4, "light-stop"],
                [0.7, 0.12, "light-stop"],
                [1, 0, "light-stop"],
              ]}
            />
          </defs>
          <Bulbs>{(bulb) => <Pool id={id} bulb={bulb} />}</Bulbs>
        </Layer>
      </div>
      <div className="theme-garland-tint" style={{ height: SPILL_HEIGHT }}>
        <Layer height={SPILL_HEIGHT}>
          <Bulbs>{(bulb) => <Pool id={id} bulb={bulb} />}</Bulbs>
        </Layer>
      </div>
      <div className="theme-garland-lights" style={{ height: HEIGHT }}>
        <Layer>
          <defs>
            <Falloffs
              id={`${id}-halo`}
              stops={[
                [0, 0.9, "light-stop"],
                [0.2, 0.32, "light-stop"],
                [0.5, 0.07, "light-stop"],
                [1, 0, "light-stop"],
              ]}
            />
            {COLOR_LIST.map((color) => (
              <radialGradient key={color} id={`${id}-glass-${color}`} cx="0.42" cy="0.48" r="0.62">
                <stop offset="0" className="light-stop-hot" data-color={color} />
                <stop offset="0.3" className="light-stop-bright" data-color={color} />
                <stop offset="0.75" className="light-stop" data-color={color} />
                <stop offset="1" className="light-stop-deep" data-color={color} />
              </radialGradient>
            ))}
            <linearGradient id={`${id}-socket`}>
              <stop offset="0" stopColor="#0b0c0e" />
              <stop offset="0.28" stopColor="#4a4d52" />
              <stop offset="0.5" stopColor="#24262a" />
              <stop offset="1" stopColor="#08090a" />
            </linearGradient>
          </defs>
          <Bulbs>{() => <path d={GLASS} className="light-unlit" />}</Bulbs>
        </Layer>
        {PHASE_LIST.map((phase) => (
          <Layer key={phase} phase={phase}>
            <Bulbs phase={phase}>{(bulb) => <LitGlass id={id} bulb={bulb} />}</Bulbs>
          </Layer>
        ))}
        <Layer strand>
          <path d={WIRE} className="light-cord" data-cord />
          <path d={WIRE} className="light-cord-twist" data-cord />
          <path d={WIRE} className="light-grab" data-cord data-grab />
          {HOOKS.map((x, index) => (
            <g
              key={x}
              transform={`translate(${x} ${HOOK})`}
              className="light-hook"
              data-hook={index}
            >
              <circle r={9} className="light-hook-catch" />
              <path d="M0-6.5V-2.4" />
              <circle r={2.4} />
            </g>
          ))}
          <Bulbs>
            {(_, index) => (
              <>
                <path d={SOCKET} fill={`url(#${id}-socket)`} />
                <path d={SOCKET_RIBS} className="light-socket-ribs" />
                <circle cy={GLASS_Y - 3} r={9} className="light-hit" data-grab-bulb={index} />
              </>
            )}
          </Bulbs>
        </Layer>
      </div>
    </div>
  );
};
