import { and, eq, gt, lte, or, sql } from "drizzle-orm";

import { db } from "#/db/drizzle-client.ts";
import { airedItem, liveSession } from "#/db/drizzle-schema.ts";
import { dayStart, today } from "#/lib/day.ts";
import { buildOpeningPrompt, buildSegmentPrompt, pickFormat } from "#/lib/prompt.ts";
import { DAILY_READ_BUDGET_USD, databaseReads, memoryReads } from "#/lib/reads.ts";
import type { Reads } from "#/lib/reads.ts";
import { SOURCE_KIND_NAMES } from "#/lib/source-kinds.ts";
import { pickCandidate } from "#/lib/sources/index.ts";
import type { SourceAccess } from "#/lib/sources/types.ts";
import type { LivePayload } from "#/lib/api-contract.ts";

const LIST_USD_PER_SECOND = 0.08;
const PROMO_USD_PER_SECOND = 0.02;
const PROMO_LAST_DAY = "2026-09-14";

/** A session is billed at least this long the moment it exists. */
export const MIN_BILLED_SECONDS = 60;
const MIN_BILLED_MS = MIN_BILLED_SECONDS * 1000;

/** What one signed-in viewer may spend a day on their own channels. */
export const DAILY_BUDGET_USD_PER_VIEWER = 20;

/** What the whole station may spend a day, the owner's CH 01 included. */
export const DAILY_BUDGET_USD = 50;
const OVERRUN_GRACE_MS = 60_000;

export const usdPerSecond = (day: string = today()) =>
  day <= PROMO_LAST_DAY ? PROMO_USD_PER_SECOND : LIST_USD_PER_SECOND;

export interface BudgetViewer {
  userId: string;
  owner: boolean;
}

/** Where aired items are kept: the database, or memory while there is none. */
export interface AiredStore {
  aired: (channelKey: string) => Promise<Set<string>>;
  mark: (channelKey: string, itemId: string, userId: string) => Promise<void>;
}

/** Whose session, when it was opened, and when it was last heard from. */
export interface SessionSpan {
  id: string;
  userId: string;
  startedAt: number;
  seenAt: number;
}

/** What may be billed since a time, in ms: by the whole station, and by the viewer unless they own it. */
export interface BilledLimits {
  station: number;
  own?: number;
}

/** Where the meter's sessions are kept: the database, or memory while there is none. */
export interface SessionStore {
  /**
   * Counts a session's first minute before fal opens it, unless that would bill past `limits` since
   * `since` (unix ms). The check and the write are one step, so two tabs can't share the last minute.
   */
  reserve: (
    session: { id: string; userId: string; at: number },
    since: number,
    limits: BilledLimits,
  ) => Promise<boolean>;
  /** fal opened the reserved session, under its own id: it is billed from now, not from the wait for it. */
  open: (reservation: string, id: string, at: number) => Promise<void>;
  /** fal didn't, so its minute was never billed. */
  release: (reservation: string) => Promise<void>;
  /** A heartbeat for it; not this viewer's session, not counted. */
  touch: (id: string, userId: string, at: number) => Promise<void>;
  /** Every session billed for any time since `since` (unix ms), and the session `id` whatever its age. */
  spans: (since: number, id?: string) => Promise<SessionSpan[]>;
}

const billedUntil = (span: SessionSpan) => Math.max(span.seenAt, span.startedAt + MIN_BILLED_MS);

const billedMsSince = (spans: SessionSpan[], since: number) =>
  spans.reduce(
    (total, span) => total + Math.max(0, billedUntil(span) - Math.max(span.startedAt, since)),
    0,
  );

export const memoryAiredStore = () => {
  const aired = new Map<string, Set<string>>();

  return {
    aired: async (channelKey) => await Promise.resolve(new Set(aired.get(channelKey))),
    mark: async (channelKey, itemId) => {
      const channel = aired.get(channelKey) ?? new Set<string>();
      channel.add(itemId);
      aired.set(channelKey, channel);

      await Promise.resolve();
    },
  } satisfies AiredStore;
};

export const memorySessionStore = () => {
  const sessions = new Map<string, SessionSpan>();

  return {
    open: async (reservation, id, at) => {
      const session = sessions.get(reservation);

      if (session !== undefined) {
        sessions.delete(reservation);
        sessions.set(id, { id, seenAt: at, startedAt: at, userId: session.userId });
      }

      await Promise.resolve();
    },
    release: async (reservation) => {
      sessions.delete(reservation);

      await Promise.resolve();
    },
    reserve: async ({ at, id, userId }, since, limits) => {
      const spans = [...sessions.values()];
      const own = spans.filter((span) => span.userId === userId);

      const fits =
        billedMsSince(spans, since) + MIN_BILLED_MS <= limits.station &&
        (limits.own === undefined || billedMsSince(own, since) + MIN_BILLED_MS <= limits.own);

      if (fits) {
        sessions.set(id, { id, seenAt: at, startedAt: at, userId });
      }

      return await Promise.resolve(fits);
    },
    spans: async (since, id) =>
      await Promise.resolve(
        [...sessions.values()].filter((span) => billedUntil(span) > since || span.id === id),
      ),
    touch: async (id, userId, at) => {
      const session = sessions.get(id);

      if (session !== undefined && session.userId === userId) {
        session.seenAt = at;
      }

      await Promise.resolve();
    },
  } satisfies SessionStore;
};

export const databaseAiredStore = (database: NonNullable<typeof db>) =>
  ({
    aired: async (channelKey) => {
      const rows = await database
        .select({ itemId: airedItem.itemId })
        .from(airedItem)
        .where(eq(airedItem.channelKey, channelKey));

      return new Set(rows.map((row) => row.itemId));
    },
    mark: async (channelKey, itemId, userId) => {
      await database
        .insert(airedItem)
        .values({ airedAt: Date.now(), channelKey, itemId, userId })
        .onConflictDoNothing();
    },
  }) satisfies AiredStore;

const billedUntilSql = sql<number>`max(${liveSession.seenAt}, ${liveSession.startedAt} + ${MIN_BILLED_MS})`;

export const databaseSessionStore = (database: NonNullable<typeof db>) =>
  ({
    open: async (reservation, id, at) => {
      await database
        .update(liveSession)
        .set({ id, seenAt: at, startedAt: at })
        .where(eq(liveSession.id, reservation));
    },
    release: async (reservation) => {
      await database.delete(liveSession).where(eq(liveSession.id, reservation));
    },
    reserve: async ({ at, id, userId }, since, limits) => {
      const billed = sql<number>`coalesce(sum(max(0, ${billedUntilSql} - max(${liveSession.startedAt}, ${since}))), 0)`;
      const station = database.select({ billed }).from(liveSession);

      const own = database
        .select({ billed })
        .from(liveSession)
        .where(eq(liveSession.userId, userId));

      const reserved = await database
        .insert(liveSession)
        .select(
          database
            .select({
              id: sql<string>`${id}`.as("id"),
              seenAt: sql<number>`${at}`.as("seen_at"),
              startedAt: sql<number>`${at}`.as("started_at"),
              userId: sql<string>`${userId}`.as("user_id"),
            })
            .from(sql`(select 1)`)
            .where(
              and(
                lte(sql`(${station})`, limits.station - MIN_BILLED_MS),
                limits.own === undefined
                  ? undefined
                  : lte(sql`(${own})`, limits.own - MIN_BILLED_MS),
              ),
            ),
        )
        .returning({ id: liveSession.id });

      return reserved.length > 0;
    },
    spans: (since, id) =>
      database
        .select({
          id: liveSession.id,
          seenAt: liveSession.seenAt,
          startedAt: liveSession.startedAt,
          userId: liveSession.userId,
        })
        .from(liveSession)
        .where(
          or(gt(billedUntilSql, since), id === undefined ? undefined : eq(liveSession.id, id)),
        ),
    touch: async (id, userId, at) => {
      await database
        .update(liveSession)
        .set({ seenAt: at })
        .where(and(eq(liveSession.id, id), eq(liveSession.userId, userId)));
    },
  }) satisfies SessionStore;

const msFor = (usd: number) => (usd / usdPerSecond()) * 1000;

const limitsFor = (viewer: BudgetViewer) =>
  ({
    own: viewer.owner ? undefined : msFor(DAILY_BUDGET_USD_PER_VIEWER),
    station: msFor(DAILY_BUDGET_USD),
  }) satisfies BilledLimits;

const msLeft = (viewer: BudgetViewer, spans: SessionSpan[], since: number) => {
  const limits = limitsFor(viewer);
  const station = limits.station - billedMsSince(spans, since);

  if (limits.own === undefined) {
    return station;
  }

  const own = spans.filter((span) => span.userId === viewer.userId);

  return Math.min(station, limits.own - billedMsSince(own, since));
};

export const createProgramming = (store: AiredStore, sessions: SessionStore, reads: Reads) => {
  const msLeftToday = async (viewer: BudgetViewer) => {
    const since = dayStart();

    return msLeft(viewer, await sessions.spans(since), since);
  };

  const budgetLeft = async (viewer: BudgetViewer) =>
    ((await msLeftToday(viewer)) / 1000) * usdPerSecond();

  const mayOpen = async (viewer: BudgetViewer) => (await msLeftToday(viewer)) >= MIN_BILLED_MS;

  const reserveSession = async (viewer: BudgetViewer, at: number = Date.now()) => {
    const id = crypto.randomUUID();
    const session = { at, id, userId: viewer.userId };

    return (await sessions.reserve(session, dayStart(), limitsFor(viewer))) ? id : undefined;
  };

  const mayContinue = async (id: string, viewer: BudgetViewer, at: number = Date.now()) => {
    const since = dayStart();
    const spans = await sessions.spans(since, id);
    const live = spans.find((span) => span.id === id && span.userId === viewer.userId);

    if (live === undefined) {
      return false;
    }

    const running = { ...live, seenAt: Math.max(live.seenAt, at) };
    const upToNow = spans.map((span) => (span === live ? running : span));

    return msLeft(viewer, upToNow, since) > -OVERRUN_GRACE_MS;
  };

  const sessionOpened = async (reservation: string, id: string, at: number = Date.now()) => {
    await sessions.open(reservation, id, at);
  };

  const sessionRefused = async (reservation: string) => {
    await sessions.release(reservation);
  };

  const sessionSeen = async (id: string, viewer: BudgetViewer, at: number = Date.now()) => {
    await sessions.touch(id, viewer.userId, at);
  };

  const nextProgram = async (
    channelKey: string,
    access: SourceAccess,
    viewer: BudgetViewer,
    opening: boolean,
  ) => {
    const readCap = DAILY_READ_BUDGET_USD[access.kind];

    const [left, spentOnReads, aired] = await Promise.all([
      budgetLeft(viewer),
      readCap === undefined ? 0 : reads.spend.spent(access.kind, dayStart()),
      store.aired(channelKey),
    ]);

    if (left <= 0) {
      return {
        kind: "off-air",
        reason: `Today's live budget ($${DAILY_BUDGET_USD_PER_VIEWER} a viewer, $${DAILY_BUDGET_USD} the station) is spent — back on air at midnight UTC.`,
      } satisfies LivePayload;
    }

    if (readCap !== undefined && spentOnReads >= readCap) {
      return {
        kind: "off-air",
        reason: `Today's ${SOURCE_KIND_NAMES[access.kind]} read budget ($${readCap}) is spent — back on air at midnight UTC.`,
      } satisfies LivePayload;
    }

    let item;

    try {
      item = await pickCandidate(access, channelKey, {
        aired,
        cache: reads.cache,
        spend: reads.spend,
      });
    } catch (error) {
      return {
        kind: "off-air",
        reason: error instanceof Error ? error.message : "The source couldn't be read",
      } satisfies LivePayload;
    }

    if (item === undefined) {
      return {
        kind: "off-air",
        reason: "Nothing worth airing on this source yet — check back soon.",
      } satisfies LivePayload;
    }

    await store.mark(channelKey, item.id, viewer.userId);
    const format = opening ? pickFormat() : undefined;
    const segment = buildSegmentPrompt(item.text, item.author.name);

    return {
      formatLabel: format?.label,
      kind: "program",
      program: {
        authorName: item.author.name,
        authorUsername: item.author.username,
        itemId: item.id,
        kind: item.kind,
        link: item.link,
        prompt: format === undefined ? segment : buildOpeningPrompt(format.world, segment),
        text: item.text,
      },
    } satisfies LivePayload;
  };

  return {
    budgetLeft,
    mayContinue,
    mayOpen,
    nextProgram,
    reserveSession,
    sessionOpened,
    sessionRefused,
    sessionSeen,
  };
};

/** The station's programming, on whichever stores the deployment has. */
export const programming =
  db === undefined
    ? createProgramming(memoryAiredStore(), memorySessionStore(), memoryReads())
    : createProgramming(databaseAiredStore(db), databaseSessionStore(db), databaseReads(db));
