"use client";

import { useCallback, useEffect, useRef } from "react";

import { cn } from "cn";

import { scrambleFrame, scrambleTicks, TICK_MS } from "#/lib/scramble.ts";
import { readingOf, scrambleChars } from "#/lib/zhuyin.ts";

export interface AnimateSectionProps<C> {
  children: React.ReactNode;
  className?: string;
  duration?: number;
  delay?: number;
  as?: C;
}

export const AnimateSection = <C extends React.ElementType>({
  children,
  duration,
  delay,
  as,
  className = "",
  ...props
}: AnimateSectionProps<C>) => {
  const Element = as ?? "div";

  return (
    <div className="animate-section">
      <Element
        style={{
          animationDelay: `${delay ?? 0}s`,
          animationDuration: `${duration ?? 0.4}s`,
        }}
        className={className}
        {...props}
      >
        {children}
      </Element>
    </div>
  );
};

const stop = (timer: React.RefObject<ReturnType<typeof setInterval> | null>) => {
  if (timer.current) {
    clearInterval(timer.current);
    timer.current = null;
  }
};

type ScrambleTextProps = {
  children: string;
  /** `lg` is a page's title. */
  size?: "default" | "lg";
  className?: string;
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "span";
  trigger?: "load" | "hover" | "both";
} & React.HTMLAttributes<HTMLElement>;

export const ScrambleText = ({
  children,
  size = "default",
  className,
  as: Element = "h1",
  trigger = "load",
  ...props
}: ScrambleTextProps) => {
  const text = children;
  const shownRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>(null);
  const insideRef = useRef(false);

  const play = useCallback(() => {
    const shown = shownRef.current;
    const heading = shown?.parentElement;

    if (!shown || !heading || timerRef.current) {
      return;
    }

    if (globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      delete shown.dataset.pending;

      return;
    }

    heading.style.minWidth = `${heading.offsetWidth}px`;
    const glyphs = scrambleChars(text);
    const reading = readingOf(text);
    const last = scrambleTicks(text, reading);
    let tick = 0;
    shown.textContent = scrambleFrame(text, reading, tick, glyphs, Math.random);
    delete shown.dataset.pending;
    timerRef.current = setInterval(() => {
      tick += 1;
      shown.textContent = scrambleFrame(text, reading, tick, glyphs, Math.random);

      if (tick >= last) {
        stop(timerRef);
        heading.style.minWidth = "";
      }
    }, TICK_MS);
  }, [text]);

  useEffect(() => {
    if (trigger !== "hover") {
      play();
    }

    const shown = shownRef.current;

    return () => {
      stop(timerRef);

      if (shown) {
        shown.textContent = text;
        shown.parentElement?.style.removeProperty("min-width");
      }
    };
  }, [play, text, trigger]);

  return (
    <Element
      className={cn(
        size === "lg" && "text-lg",
        "text-foreground-highlighted leading-none font-medium",
        className,
      )}
      onMouseEnter={
        trigger === "load"
          ? undefined
          : () => {
              if (!insideRef.current) {
                insideRef.current = true;
                play();
              }
            }
      }
      onMouseLeave={() => {
        insideRef.current = false;
      }}
      {...props}
    >
      <span ref={shownRef} data-scramble data-pending={trigger === "hover" ? undefined : ""}>
        {text}
      </span>
    </Element>
  );
};
