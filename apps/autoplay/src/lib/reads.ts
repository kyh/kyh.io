import { and, eq, gte, lt, sql } from "drizzle-orm";
import type { z } from "zod";

import type { db } from "#/db/drizzle-client.ts";
import { sourceCache, sourceRead } from "#/db/drizzle-schema.ts";
import type { SourceKind } from "#/lib/source-kinds.ts";

/** What a day of reads may cost, per kind; undefined is free, and only X bills. */
export const DAILY_READ_BUDGET_USD = {
  gmail: undefined,
  rss: undefined,
  x: 10,
  youtube: undefined,
} satisfies Record<SourceKind, number | undefined>;

export interface CacheStore {
  /** What is under `key`, if it is there and has not expired — parsed, since it comes back as data. */
  get: <T>(key: string, schema: z.ZodType<T>) => Promise<T | null>;
  /** Writes `value` under `key` for `ttlMs`, unless it fails the schema `get` would read it back with. */
  set: <T>(key: string, schema: z.ZodType<T>, value: T, ttlMs: number) => Promise<void>;
}

export interface SpendStore {
  /** Dollars spent reading sources of `kind` since `since` (unix ms). */
  spent: (kind: SourceKind, since: number) => Promise<number>;
  /** A paid read on a channel, priced at what the API bills for what it returned. */
  record: (kind: SourceKind, channelKey: string, usd: number, at?: number) => Promise<void>;
}

/** The cache and the ledger together: what an adapter is handed. */
export interface Reads {
  cache: CacheStore;
  spend: SpendStore;
}

export const memoryReads = () => {
  const entries = new Map<string, { value: unknown; expiresAt: number }>();
  const ledger: { kind: SourceKind; channelKey: string; usd: number; at: number }[] = [];

  const lookup = <T>(key: string, schema: z.ZodType<T>) => {
    const entry = entries.get(key);

    if (entry === undefined) {
      return null;
    }

    if (entry.expiresAt <= Date.now()) {
      entries.delete(key);

      return null;
    }

    const parsed = schema.safeParse(entry.value);

    return parsed.success ? parsed.data : null;
  };

  return {
    cache: {
      get: async (key, schema) => await Promise.resolve(lookup(key, schema)),
      set: async (key, schema, value, ttlMs) => {
        const parsed = schema.safeParse(value);

        if (parsed.success) {
          entries.set(key, { expiresAt: Date.now() + ttlMs, value: parsed.data });
        }

        await Promise.resolve();
      },
    },
    spend: {
      record: async (kind, channelKey, usd, at = Date.now()) => {
        if (usd > 0) {
          ledger.push({ at, channelKey, kind, usd });
        }

        await Promise.resolve();
      },
      spent: async (kind, since) => {
        let total = 0;

        for (const row of ledger) {
          if (row.kind === kind && row.at >= since) {
            total += row.usd;
          }
        }

        return await Promise.resolve(total);
      },
    },
  } satisfies Reads;
};

export const databaseReads = (database: NonNullable<typeof db>) =>
  ({
    cache: {
      get: async (key, schema) => {
        const rows = await database
          .select()
          .from(sourceCache)
          .where(eq(sourceCache.key, key))
          .limit(1);

        const [row] = rows;

        if (row === undefined) {
          return null;
        }

        if (row.expiresAt <= Date.now()) {
          await database.delete(sourceCache).where(eq(sourceCache.key, key));

          return null;
        }

        const parsed = schema.safeParse(row.value);

        return parsed.success ? parsed.data : null;
      },
      set: async (key, schema, written, ttlMs) => {
        const now = Date.now();
        const expiresAt = now + ttlMs;
        const parsed = schema.safeParse(written);

        if (!parsed.success) {
          return;
        }

        const value = parsed.data;
        await database
          .insert(sourceCache)
          .values({ expiresAt, key, value })
          .onConflictDoUpdate({ set: { expiresAt, value }, target: sourceCache.key });
        await database.delete(sourceCache).where(lt(sourceCache.expiresAt, now));
      },
    },
    spend: {
      record: async (kind, channelKey, usd, at = Date.now()) => {
        if (usd <= 0) {
          return;
        }

        await database
          .insert(sourceRead)
          .values({ channelKey, id: crypto.randomUUID(), kind, readAt: at, usd });
      },
      spent: async (kind, since) => {
        const rows = await database
          .select({ total: sql<number>`coalesce(sum(${sourceRead.usd}), 0)` })
          .from(sourceRead)
          .where(and(eq(sourceRead.kind, kind), gte(sourceRead.readAt, since)));

        return rows[0]?.total ?? 0;
      },
    },
  }) satisfies Reads;
