"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import type { Bulb } from "./lights.ts";
import { themeOf } from "./index.ts";
import { useSvgId } from "#/lib/svg-id.ts";
import { bulbsOf, COLORS, HOOK, PHASES, SAG, SPAN, SPANS, wirePath } from "./lights.ts";
import { ShadeDots } from "./piece.tsx";
import { useTheme } from "./store.ts";

const WIRE = wirePath();
const BULBS = bulbsOf();
const WIDTH = SPAN * SPANS;
const HEIGHT = HOOK + SAG + 24;
const GLOW_HEIGHT = HOOK + SAG + 72;
const DRAWS_ITS_OWN = new Set(["/showcase"]);
const PHASE_LIST = Array.from({ length: PHASES }, (_, phase) => phase);

const BULB =
  "M0 4.5C-4.6 4.5-5.3 9.2-4.4 12.6-3.6 15.8-1.8 19-.6 19.7Q0 20 .6 19.7C1.8 19 3.6 15.8 4.4 12.6 5.3 9.2 4.6 4.5 0 4.5Z";

const BULB_SHADE =
  "M0 4.5C4.6 4.5 5.3 9.2 4.4 12.6 3.6 15.8 1.8 19 .6 19.7Q0 20 0 19.6C2.4 16.4 3.2 9.4 0 4.5Z";

const BULB_CORE =
  "M-.4 7.4C-2.4 7.6-2.7 10.6-2.2 12.6-1.8 14.2-1 15.4-.4 15.4.4 15.4 1.1 13.6 1.2 11.6 1.3 9.4.9 7.3-.4 7.4Z";

const SOCKET = "M-2.9-1.2H2.9V4.4Q2.9 5.6 1.7 5.6H-1.7Q-2.9 5.6-2.9 4.4Z";
const SOCKET_SHADE = "M.9-1.2H2.9V4.4Q2.9 5.6 1.7 5.6H.9Z";
const SOCKET_RIBS = "M-2.9 1.4H2.9M-2.9 3.4H2.9";

const placeOf = (bulb: Bulb) => `translate(${bulb.x} ${bulb.y}) rotate(${bulb.tilt})`;

const Glass = ({ dots, lit }: { dots: string; lit: boolean }) => (
  <>
    <path d={BULB} className={lit ? "light-lit" : "light-unlit"} />
    <path d={BULB_SHADE} className={lit ? "light-lit-shade" : "light-unlit-shade"} />
    <path d={BULB_SHADE} fill={`url(#${dots})`} />
    {lit && <path d={BULB_CORE} className="light-core" />}
    <path d={BULB} className="light-ink" />
  </>
);

const Bulbs = ({
  phase,
  children,
}: {
  phase?: number;
  children: (bulb: Bulb) => React.ReactNode;
}) =>
  BULBS.filter((bulb) => phase === undefined || bulb.phase === phase).map((bulb) => (
    <g key={bulb.x} transform={placeOf(bulb)} className="light" data-color={bulb.color}>
      {children(bulb)}
    </g>
  ));

const Layer = ({
  children,
  phase,
  height = HEIGHT,
}: {
  children: React.ReactNode;
  phase?: number;
  height?: number;
}) => (
  <svg
    width={WIDTH}
    height={height}
    viewBox={`0 0 ${WIDTH} ${height}`}
    className="theme-garland-layer"
    data-phase={phase}
  >
    {children}
  </svg>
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

export const ThemeGarland = () => {
  const { garland } = themeOf(useTheme());
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const id = useSvgId("garland");
  const shown = garland !== null && !DRAWS_ITS_OWN.has(pathname);
  usePausedOffscreen(ref, shown);

  if (!shown) {
    return null;
  }

  return (
    <div
      ref={ref}
      className="theme-garland"
      data-garland={garland}
      style={{ height: GLOW_HEIGHT }}
      aria-hidden="true"
    >
      <div className="theme-garland-glow">
        <Layer height={GLOW_HEIGHT}>
          <defs>
            {Array.from({ length: COLORS }, (_, color) => (
              <radialGradient key={color} id={`${id}-glow-${color}`}>
                <stop offset="0" className="light-glow-stop" data-color={color} />
                <stop
                  offset="0.14"
                  className="light-glow-stop"
                  data-color={color}
                  stopOpacity={0.75}
                />
                <stop
                  offset="0.42"
                  className="light-glow-stop"
                  data-color={color}
                  stopOpacity={0.28}
                />
                <stop offset="1" className="light-glow-stop" data-color={color} stopOpacity={0} />
              </radialGradient>
            ))}
          </defs>
        </Layer>
        {PHASE_LIST.map((phase) => (
          <Layer key={phase} phase={phase} height={GLOW_HEIGHT}>
            <Bulbs phase={phase}>
              {(bulb) => (
                <ellipse cx={0} cy={13} rx={34} ry={40} fill={`url(#${id}-glow-${bulb.color})`} />
              )}
            </Bulbs>
          </Layer>
        ))}
      </div>
      <div className="theme-garland-lights" style={{ height: HEIGHT }}>
        <Layer>
          <defs>
            <ShadeDots id={`${id}-dots`} size={0.75} />
          </defs>
          <path d={WIRE} className="light-wire" />
          <Bulbs>{() => <Glass dots={`${id}-dots`} lit={false} />}</Bulbs>
        </Layer>
        {PHASE_LIST.map((phase) => (
          <Layer key={phase} phase={phase}>
            <Bulbs phase={phase}>{() => <Glass dots={`${id}-dots`} lit />}</Bulbs>
          </Layer>
        ))}
        <Layer>
          <Bulbs>
            {() => (
              <>
                <path d={SOCKET} className="light-socket" />
                <path d={SOCKET_SHADE} className="light-socket-shade" />
                <path d={SOCKET_SHADE} fill={`url(#${id}-dots)`} />
                <path d={SOCKET_RIBS} className="light-socket-ribs" />
                <path d={SOCKET} className="light-ink" />
              </>
            )}
          </Bulbs>
        </Layer>
      </div>
    </div>
  );
};
