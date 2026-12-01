"use client";

import { isActive, statusOf } from "@repo/commuting-clawders-mod/run";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { demoAt, formatTokens } from "#/lib/demo.ts";
import type { Line } from "#/lib/demo.ts";
import type { Standing, Totals } from "#/lib/standings.ts";
import { INSTALL_COMMAND } from "#/lib/site.ts";

import { ClawdSprite } from "./clawd-sprite.tsx";
import { CopyCommand } from "./copy-command.tsx";
import { Leaderboard } from "./leaderboard.tsx";

const TICK_MS = 100;
const STILL_SECONDS = 9;
const SPINNER = ["·", "✢", "✳", "✶", "✻", "✽", "✻", "✶", "✳", "✢"];
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const subscribeMotion = (onChange: () => void) => {
  const query = matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);

  return () => {
    query.removeEventListener("change", onChange);
  };
};

const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    subscribeMotion,
    () => matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

type World = Awaited<ReturnType<typeof loadWorld>>;

const loadWorld = async (host: HTMLElement) => {
  const { mountWorld } = await import("@repo/commuting-clawders-mod/world");

  return mountWorld(host);
};

const Prompt = ({ text }: { text: string }) => (
  <p className="t-prompt">
    <span className="t-caret">❯</span> {text}
  </p>
);

const TranscriptLine = ({ line }: { line: Line }) => {
  if (line.kind === "prompt") {
    return <Prompt text={line.text} />;
  }

  if (line.kind === "note") {
    return <p className="t-note">{line.text}</p>;
  }

  if (line.kind === "say") {
    return (
      <p className="t-say">
        <span className="t-dot">⏺</span> {line.text}
      </p>
    );
  }

  if (line.kind === "diff") {
    return (
      <div className="t-diff">
        {line.removed ? <p className="t-removed">- {line.removed}</p> : null}
        <p className="t-added">+ {line.added}</p>
      </div>
    );
  }

  return (
    <div className="t-tool">
      <p>
        <span className="t-dot t-ok">⏺</span> <b>{line.name}</b>({line.target})
      </p>
      <p className="t-result">⎿ {line.result}</p>
    </div>
  );
};

const Composer = ({ input }: { input: string }) => (
  <div aria-hidden="true" className="composer">
    <div className="input">
      <span className="t-caret">❯</span> {input}
      <span className="caret" />
    </div>
    <p className="t-hints">
      <span className="t-clay">⏵⏵ auto mode on</span> (shift+tab to cycle) · esc to interrupt
    </p>
  </div>
);

export const Demo = ({ standings, totals }: { standings: Standing[]; totals: Totals }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World | null>(null);
  const isStill = usePrefersReducedMotion();
  const [elapsed, setElapsed] = useState(0);
  const [coins, setCoins] = useState(0);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const time = isStill ? STILL_SECONDS : elapsed;
  const state = demoAt(time);

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const host = hostRef.current;

    if (host) {
      let isMounted = true;

      const mount = async () => {
        const world = await loadWorld(host);

        if (isMounted) {
          worldRef.current = world;
        } else {
          world.dispose();
        }
      };

      void mount();

      cleanup = () => {
        isMounted = false;
        worldRef.current?.dispose();
        worldRef.current = null;
      };
    }

    return cleanup;
  }, []);

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    if (!isStill) {
      const startedAt = performance.now();

      const timer = setInterval(() => {
        setElapsed((performance.now() - startedAt) / 1000);
        setCoins(worldRef.current?.coins() ?? 0);
      }, TICK_MS);

      cleanup = () => {
        clearInterval(timer);
      };
    }

    return cleanup;
  }, [isStill]);

  useEffect(() => {
    const { run } = state;
    const tokens = run.kind === "idle" ? (run.last?.tokens ?? 0) : run.tokens;
    worldRef.current?.setRun({ isActive: !isStill && isActive(run), tokens });
  });

  const glyph = SPINNER[Math.floor(time * 6) % SPINNER.length];

  return (
    <section aria-label="Commuting Clawders running beside Claude Code" className="demo">
      <div className="terminal" id="terminal">
        {isLeaderboardOpen ? (
          <div className="board-view">
            <Prompt text="/leaderboard" />
            <Leaderboard standings={standings} totals={totals} />
          </div>
        ) : (
          <>
            <fieldset className="welcome">
              <legend>Commuting Clawders</legend>
              <ClawdSprite />
              <p>Keep Claude working. Every token Claude writes is a point.</p>
            </fieldset>

            <div className="session">
              <Prompt text="install it" />
              <CopyCommand command={INSTALL_COMMAND} />
              <p className="t-result">
                ⎿ Paste that into Claude Code. The pane opens on your next session.
              </p>
              <Prompt text="what does it need?" />
              <p className="t-say">
                <span className="t-dot">⏺</span> macOS or Linux, with Google Chrome and Node.js.
                kitty or Ghostty draw the real picture; other terminals get blocks. Start with{" "}
                <code>CLAUDE_CODE_NO_FLICKER=1</code> so the pane docks on the right.
              </p>
              <Prompt text="how do I score?" />
              <p className="t-say">
                <span className="t-dot">⏺</span> Every output token is a point. When Claude
                finishes, send the next prompt within 5 seconds or the run ends and goes on the
                leaderboard.
              </p>
            </div>

            <div aria-hidden="true" className="live">
              <div className="transcript">
                {state.lines.map((line, index) => (
                  <TranscriptLine key={index} line={line} />
                ))}
              </div>
              <p className="t-spinner">
                {state.spinner ? (
                  <>
                    <span className="t-glyph">{glyph}</span>{" "}
                    <span className="t-verb">{state.spinner.verb}…</span>{" "}
                    <span className="t-dim">
                      ({state.spinner.seconds}s · ↓ {formatTokens(state.spinner.tokens)} tokens ·
                      esc to interrupt)
                    </span>
                  </>
                ) : (
                  " "
                )}
              </p>
            </div>
          </>
        )}
        <Composer input={isLeaderboardOpen ? "" : state.input} />
      </div>

      <div className="pane">
        <div className="pane-bar">
          <span>Commuting Clawders</span>
          <button
            aria-controls="terminal"
            aria-pressed={isLeaderboardOpen}
            className="pane-button"
            onClick={() => {
              setIsLeaderboardOpen((isOpen) => !isOpen);
            }}
            type="button"
          >
            [Leaderboard]
          </button>
        </div>
        <div className="pane-screen" ref={hostRef} />
        <p aria-live="off" className="pane-status">
          {statusOf(state.run, coins)}
        </p>
      </div>
    </section>
  );
};
