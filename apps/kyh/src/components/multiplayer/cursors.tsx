"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { AvatarGroup } from "#/components/avatar-group.tsx";
import { ChatBubble } from "#/components/chat-bubble.tsx";
import { Cursor } from "#/components/cursor.tsx";
import type { Player } from "#/lib/player.ts";
import type { Line } from "#/lib/chat.ts";
import { lineOf, readChat } from "#/lib/chat.ts";
import { lastPointer, subscribeToPointer } from "#/lib/pointer.ts";
import { asFinite } from "#/lib/wire.ts";
import { useChat, usePlayers, useRoomClock, useSelf } from "./provider.tsx";
import type { PagePoint } from "#/lib/page-point.ts";

const pagePointOf = (state: Player["state"]) => {
  const fromCenter = asFinite(state.fromCenter);
  const fromTop = asFinite(state.fromTop);

  return (
    fromCenter === null || fromTop === null ? null : { fromCenter, fromTop }
  ) satisfies PagePoint | null;
};

const OWN_CURSORS = new Set(["/showcase"]);

interface OwnChatProps {
  line: Line | null;
  color: string;
  hue: string;
}

const OwnChat = ({ line, color, hue }: OwnChatProps) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      subscribeToPointer(() => {
        const at = lastPointer();

        if (at?.kind === "mouse") {
          ref.current?.style.setProperty("transform", `translate(${at.x + 6}px, ${at.y + 10}px)`);
        }
      }),
    [],
  );

  return (
    <div
      ref={ref}
      className="pointer-events-none fixed top-0 left-0 z-[2]"
      style={{ transform: "translate(50vw, 50vh)" }}
      aria-live="polite"
    >
      {line && <ChatBubble line={line} color={color} hue={hue} />}
    </div>
  );
};

const Cursors = () => {
  const pathname = usePathname();
  const ownsCursors = OWN_CURSORS.has(pathname);
  const players = usePlayers();
  const me = useSelf();
  const now = useRoomClock();
  const { draft, said } = useChat(!ownsCursors);

  const others = Object.entries(ownsCursors ? {} : players);
  const at = others.length > 0 || said ? now() : 0;

  const visible = others.flatMap(([id, player]) => {
    const point = pagePointOf(player.state);

    return point && player.state.pathname === pathname
      ? [{ chat: readChat(player.state, at), id, player, point }]
      : [];
  });

  const ownSaid = said && said.until > at ? said : null;

  const [, setWoken] = useState(0);
  let nextUntil = ownSaid?.until ?? Infinity;

  for (const { chat } of visible) {
    nextUntil = Math.min(nextUntil, chat.said?.until ?? Infinity);
  }

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    if (Number.isFinite(nextUntil)) {
      const timer = window.setTimeout(
        () => {
          setWoken((count) => count + 1);
        },
        nextUntil - now() + 50,
      );

      cleanup = () => {
        window.clearTimeout(timer);
      };
    }

    return cleanup;
  }, [nextUntil, now]);

  return (
    <>
      {visible.map(({ chat, id, player, point }) => (
        <Cursor
          key={id}
          at={point}
          t={asFinite(player.state.t) ?? now()}
          color={player.color}
          hue={player.hue}
          chat={chat}
        />
      ))}
      {me && !ownsCursors && (
        <OwnChat line={lineOf({ said: ownSaid, typing: draft })} color={me.color} hue={me.hue} />
      )}
    </>
  );
};

export const Multiplayer = () => (
  <>
    <div className="fixed top-6 right-6 z-[1]">
      <AvatarGroup />
    </div>
    <Cursors />
  </>
);
