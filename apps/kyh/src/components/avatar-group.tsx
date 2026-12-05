"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";

import { EggCatcher, EggProgress, useEggsAwake } from "#/easter-eggs/provider.tsx";
import { gradientOf, ownColor, subscribeToOwnColor } from "#/lib/color.ts";
import { useRoster } from "./multiplayer/provider.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.tsx";

/** Max avatar slots in the header, including your own. When there are more,
 * the last slot becomes a "+N" overflow indicator. */
export const MAX_AVATARS = 5;

export const AvatarGroup = () => {
  const pathname = usePathname();
  const color = useSyncExternalStore(subscribeToOwnColor, ownColor, () => null);
  const awake = useEggsAwake();

  const players = useRoster().toSorted(
    (a, b) => Number(b.pathname === pathname) - Number(a.pathname === pathname),
  );

  const onlyMe = players.length < 1;

  const overflowing = players.length > MAX_AVATARS - 1;
  const visiblePlayers = overflowing ? players.slice(0, MAX_AVATARS - 2) : players;
  const hiddenCount = players.length - visiblePlayers.length;
  const hiddenLabel = `${hiddenCount} more ${hiddenCount === 1 ? "visitor" : "visitors"}`;

  return (
    <ul className="mr-2 flex transition-opacity duration-[230ms] ease-out">
      <AnimatePresence mode="popLayout">
        <motion.li
          className="relative -mr-2 rounded-full shadow-md"
          data-hat-perch="me"
          style={{ zIndex: MAX_AVATARS }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: onlyMe && !awake ? 0.2 : 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          layout
        >
          <Tooltip placement="bottom-end">
            <TooltipTrigger
              className="flex h-7 w-7"
              aria-label={onlyMe ? "You're the only one here" : "You"}
            >
              <EggCatcher>
                <span
                  className="size-full rounded-full"
                  style={{ background: color ? gradientOf(color) : undefined }}
                  aria-hidden="true"
                />
              </EggCatcher>
            </TooltipTrigger>
            <TooltipContent className="px-2 py-0.5 text-xs">
              {onlyMe ? "You're the only one here 🥺" : "You"}
              <EggProgress />
            </TooltipContent>
          </Tooltip>
        </motion.li>
        {visiblePlayers.map((player, index) => {
          const anotherPage = player.pathname !== pathname;

          let label = "Visitor";

          if (anotherPage) {
            label += " (on another page)";
          }

          return (
            <motion.li
              key={player.id}
              className="-mr-2 rounded-full shadow-md"
              style={{
                background: gradientOf(player),
                zIndex: MAX_AVATARS - 1 - index,
              }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: anotherPage ? 0.2 : 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              layout
            >
              <Tooltip placement="bottom-end">
                <TooltipTrigger className="flex h-7 w-7" aria-label={label}>
                  <span aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent className="px-2 py-0.5 text-xs">{label}</TooltipContent>
              </Tooltip>
            </motion.li>
          );
        })}
        {overflowing && (
          <motion.li
            key="overflow"
            className="bg-background-hover text-foreground -mr-2 rounded-full shadow-md"
            style={{ zIndex: 0 }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            layout
          >
            <Tooltip placement="bottom-end">
              <TooltipTrigger
                className="flex h-7 w-7 items-center justify-center text-[10px] font-medium tabular-nums"
                aria-label={hiddenLabel}
              >
                +{hiddenCount}
              </TooltipTrigger>
              <TooltipContent className="px-2 py-0.5 text-xs">{hiddenLabel}</TooltipContent>
            </Tooltip>
          </motion.li>
        )}
      </AnimatePresence>
    </ul>
  );
};
