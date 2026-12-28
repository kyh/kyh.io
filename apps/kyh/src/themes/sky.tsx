"use client";

import { useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { Stage } from "./fireworks/stage.ts";
import { themeOf } from "./index.ts";
import { useTheme } from "./store.ts";

const DRAWS_ITS_OWN = new Set(["/showcase"]);

const loadStage = async () => await import("./fireworks/stage.ts");

const Fireworks = () => {
  const sky = useRef<HTMLCanvasElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage>(null);
  const [box, setBox] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    let gone = false;

    const start = async () => {
      try {
        const { createStage } = await loadStage();

        if (!gone && sky.current && ground.current) {
          stage.current = createStage({
            ground: ground.current,
            onBlocked: setBlocked,
            onBox: setBox,
            sky: sky.current,
          });
        }
      } catch (error) {
        console.warn("The fireworks did not load:", error);
      }
    };

    void start();

    return () => {
      gone = true;
      stage.current?.stop();
      stage.current = null;
    };
  }, []);

  return (
    <>
      <canvas ref={sky} className="theme-sky" data-sky="fireworks" aria-hidden="true" />
      <div className="theme-ground">
        <canvas ref={ground} aria-hidden="true" />
        {box && (
          <button
            type="button"
            className="theme-matchbox"
            aria-label="Light the fireworks again"
            onClick={() => stage.current?.press()}
            onPointerEnter={() => stage.current?.hover(true)}
            onPointerLeave={() => stage.current?.hover(false)}
            onFocus={() => stage.current?.hover(true)}
            onBlur={() => stage.current?.hover(false)}
          />
        )}
        <output>{box && blocked ? "Allow the pop-up, then press again" : null}</output>
      </div>
    </>
  );
};

export const ThemeSky = () => {
  const { sky } = themeOf(useTheme());
  const still = useReducedMotion();
  const pathname = usePathname();

  return sky !== null && still !== true && !DRAWS_ITS_OWN.has(pathname) ? <Fireworks /> : null;
};
