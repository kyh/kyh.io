import { and, count, countDistinct, desc, eq, gt, lt, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache.js";

import { db } from "#/db/client.ts";
import { run } from "#/db/schema.ts";

import type { Run } from "./runs.ts";

const LEADERBOARD_SIZE = 100;

const best = sql<number>`max(${run.tokens})`;

export const standings = () =>
  db
    .select({
      coins: run.coins,
      endedAt: run.endedAt,
      name: run.name,
      seconds: run.seconds,
      tokens: best,
    })
    .from(run)
    .groupBy(run.name)
    .orderBy(desc(best))
    .limit(LEADERBOARD_SIZE);

export type Standing = Awaited<ReturnType<typeof standings>>[number];

export const totals = async () => {
  const [row] = await db
    .select({
      coins: sql<number>`coalesce(sum(${run.coins}), 0)`,
      players: countDistinct(run.name),
      tokens: sql<number>`coalesce(sum(${run.tokens}), 0)`,
    })
    .from(run);

  return row ?? { coins: 0, players: 0, tokens: 0 };
};

export type Totals = Awaited<ReturnType<typeof totals>>;

/** Tag on the cached board; a posted run expires it. */
export const BOARD_TAG = "board";

export const board = async () => {
  "use cache";
  cacheTag(BOARD_TAG);
  cacheLife({ expire: 86_400, revalidate: 10 });
  const [rows, total] = await Promise.all([standings(), totals()]);

  return { rows, total };
};

const POSTS_PER_WINDOW = 20;
const WINDOW_MS = 10 * 60 * 1000;

/** Saves a run and answers its place on the board; null when its poster has posted too many lately. */
export const saveRun = async (posted: Run, poster: string) => {
  const endedAt = Date.now();
  const lately = and(eq(run.poster, poster), gt(run.endedAt, endedAt - WINDOW_MS));
  const recent = db.$count(run, lately);

  const saved = await db
    .insert(run)
    .select(
      db
        .select({
          coins: sql<number>`${posted.coins}`.as("coins"),
          endedAt: sql<number>`${endedAt}`.as("ended_at"),
          name: sql<string>`${posted.name}`.as("name"),
          poster: sql<string>`${poster}`.as("poster"),
          seconds: sql<number>`${posted.seconds}`.as("seconds"),
          tokens: sql<number>`${posted.tokens}`.as("tokens"),
        })
        .from(sql`(select 1)`)
        .where(lt(recent, POSTS_PER_WINDOW)),
    )
    .returning({ id: run.id });

  if (saved.length === 0) {
    return null;
  }

  const bests = db
    .select({ best: best.as("best") })
    .from(run)
    .groupBy(run.name)
    .as("bests");

  const mine = db.select({ best }).from(run).where(eq(run.name, posted.name));
  const [row] = await db.select({ ahead: count() }).from(bests).where(gt(bests.best, mine));

  return (row?.ahead ?? 0) + 1;
};
