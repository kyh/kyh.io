import { and, asc, eq, isNull, max } from "drizzle-orm";
import { z } from "zod";

import { db } from "#/db/drizzle-client.ts";
import { account, source } from "#/db/drizzle-schema.ts";
import { env } from "#/lib/env.ts";
import { googleAccessToken } from "#/lib/grants.ts";
import { GOOGLE_SOURCES, OWNER_SOURCE_ID } from "#/lib/source-kinds.ts";
import type { SourceKind } from "#/lib/source-kinds.ts";
import { fetchFeed } from "#/lib/sources/rss.ts";
import type { SourceAccess } from "#/lib/sources/types.ts";
import { freshXAccount } from "#/lib/x-account.ts";
import type { ChannelSummary } from "#/lib/api-contract.ts";
import type { BudgetViewer } from "#/lib/live.ts";

/** The signed-in user, as much of it as the lineup needs. Null for a visitor. */
export type Viewer = { user: { id: string; username?: string | null } } | null;

/**
 * A channel as this viewer may watch it. "live" means their watching runs a
 * session: it is their source, read with their grant. Anyone else on the
 * public channel gets the replay, and a grant that no longer works says why.
 */
export type ResolvedSource =
  | { mode: "live"; channelKey: string; kind: SourceKind; access: SourceAccess }
  | { mode: "replay"; channelKey: string; kind: SourceKind }
  | { mode: "off-air"; channelKey: string; kind: SourceKind; reason: string };

const rssConfigSchema = z.object({ title: z.string(), url: z.string() });

type SourceRow = typeof source.$inferSelect;

export const isOwnerHandle = (username: string | null | undefined) =>
  username !== undefined &&
  username !== null &&
  env.OWNER_X_USERNAME !== undefined &&
  username.toLowerCase() === env.OWNER_X_USERNAME.toLowerCase();

/** The same viewer as the budgets see them. */
export const budgetViewerOf = (viewer: NonNullable<Viewer>) =>
  ({
    owner: isOwnerHandle(viewer.user.username),
    userId: viewer.user.id,
  }) satisfies BudgetViewer;

const ownerChannel: (owner: boolean) => ChannelSummary = (owner) =>
  ({
    kind: "x",
    label: env.OWNER_X_USERNAME === undefined ? "public access" : `@${env.OWNER_X_USERNAME}`,
    mode: owner ? "live" : "replay",
    number: 1,
    sourceId: OWNER_SOURCE_ID,
  }) satisfies ChannelSummary;

const toChannel: (row: SourceRow, number: number) => ChannelSummary = (row, number) =>
  ({
    kind: row.kind,
    label: row.label,
    mode: "live",
    number,
    sourceId: row.id,
  }) satisfies ChannelSummary;

interface NewSource {
  kind: SourceKind;
  key: string;
  label: string;
  accountId?: string;
  config?: string;
}

const insertSource = async (database: NonNullable<typeof db>, userId: string, entry: NewSource) => {
  const rows = await database
    .select({ last: max(source.position) })
    .from(source)
    .where(eq(source.userId, userId));

  await database
    .insert(source)
    .values({
      accountId: entry.accountId ?? null,
      config: entry.config ?? null,
      createdAt: Date.now(),
      id: crypto.randomUUID(),
      key: entry.key,
      kind: entry.kind,
      label: entry.label,
      position: (rows[0]?.last ?? 0) + 1,
      userId,
    })
    .onConflictDoUpdate({
      set: { config: entry.config ?? null, label: entry.label },
      target: [source.userId, source.key],
    });
};

const insertSources: (
  database: NonNullable<typeof db>,
  userId: string,
  entries: NewSource[],
  index: number,
) => Promise<void> = async (database, userId, entries, index) => {
  const entry = entries[index];

  if (entry === undefined) {
    return;
  }

  await insertSource(database, userId, entry);
  await insertSources(database, userId, entries, index + 1);
};

const grantedScopes = (scope: string | null) => (scope ?? "").split(/[,\s]+/u);

/**
 * The sources a user's grants imply. Their X is a source unless it is the
 * owner's, which is CH 01 already; a Google grant is a source per scope it
 * carries, so one consent can add two channels.
 */
export const ensureSources = async (viewer: NonNullable<Viewer>) => {
  if (db === undefined) {
    return;
  }

  const accounts = await db.select().from(account).where(eq(account.userId, viewer.user.id));
  const wanted: NewSource[] = [];

  for (const row of accounts) {
    if (row.providerId === "twitter" && !isOwnerHandle(viewer.user.username)) {
      const { username } = viewer.user;
      wanted.push({
        accountId: row.id,
        key: `x:${row.accountId}`,
        kind: "x",
        label: username === undefined || username === null ? "your X" : `@${username}`,
      });
    }

    if (row.providerId === "google") {
      const scopes = grantedScopes(row.scope);

      for (const entry of GOOGLE_SOURCES) {
        if (!scopes.includes(entry.scope)) {
          continue;
        }

        wanted.push({
          accountId: row.id,
          key: `${entry.kind}:${row.accountId}`,
          kind: entry.kind,
          label: entry.label,
        });
      }
    }
  }

  await insertSources(db, viewer.user.id, wanted, 0);
};

export const listChannels = async (viewer: Viewer) => {
  const channels = [ownerChannel(viewer !== null && isOwnerHandle(viewer.user.username))];

  if (viewer === null || db === undefined) {
    return channels;
  }

  const rows = await db
    .select()
    .from(source)
    .where(and(eq(source.userId, viewer.user.id), isNull(source.removedAt)))
    .orderBy(asc(source.position));

  for (const row of rows) {
    channels.push(toChannel(row, channels.length + 1));
  }

  return channels;
};

const parseRssConfig = (row: SourceRow) => {
  let config: unknown;

  try {
    config = JSON.parse(row.config ?? "null");
  } catch {
    return null;
  }

  const parsed = rssConfigSchema.safeParse(config);

  return parsed.success ? parsed.data : null;
};

type Access = { access: SourceAccess } | { noAccessReason: string };

const xAccess: (userId: string) => Promise<Access> = async (userId) => {
  const grant = await freshXAccount(userId);

  return grant === null
    ? { noAccessReason: "X connection expired — sign in again" }
    : { access: { accessToken: grant.accessToken, kind: "x", xUserId: grant.xUserId } };
};

const accessFor: (row: SourceRow, userId: string) => Promise<Access> = async (row, userId) => {
  switch (row.kind) {
    case "x": {
      return await xAccess(userId);
    }

    case "gmail":
    case "youtube": {
      const accessToken =
        row.accountId === null ? undefined : await googleAccessToken(row.accountId, userId);

      return accessToken === undefined
        ? { noAccessReason: "Google connection expired — reconnect it in sources" }
        : { access: { accessToken, kind: row.kind } };
    }

    case "rss": {
      const config = parseRssConfig(row);

      return config === null
        ? { noAccessReason: "This feed's settings are unreadable — remove and re-add it" }
        : { access: { kind: "rss", url: config.url } };
    }

    default: {
      return row.kind satisfies never;
    }
  }
};

const resolved = (channelKey: string, kind: SourceKind, outcome: Access) =>
  ("access" in outcome
    ? { access: outcome.access, channelKey, kind, mode: "live" }
    : {
        channelKey,
        kind,
        mode: "off-air",
        reason: outcome.noAccessReason,
      }) satisfies ResolvedSource;

/**
 * The channel behind a source id, as this viewer may use it. The public
 * channel resolves for everyone; a `source` row only for the user it belongs
 * to — a lineup is private, so someone else's id is simply not found.
 */
export const resolveSource = async (sourceId: string, viewer: Viewer) => {
  if (sourceId === OWNER_SOURCE_ID) {
    if (viewer === null || !isOwnerHandle(viewer.user.username)) {
      return {
        channelKey: OWNER_SOURCE_ID,
        kind: "x",
        mode: "replay",
      } satisfies ResolvedSource | null;
    }

    return resolved(
      OWNER_SOURCE_ID,
      "x",
      await xAccess(viewer.user.id),
    ) satisfies ResolvedSource | null;
  }

  if (viewer === null || db === undefined) {
    return null;
  }

  const rows = await db
    .select()
    .from(source)
    .where(
      and(eq(source.id, sourceId), eq(source.userId, viewer.user.id), isNull(source.removedAt)),
    )
    .limit(1);

  const [row] = rows;

  if (row === undefined) {
    return null;
  }

  return resolved(
    row.id,
    row.kind,
    await accessFor(row, viewer.user.id),
  ) satisfies ResolvedSource | null;
};

/**
 * A feed URL as a channel. The feed is fetched and parsed here, so a bad URL
 * is an error now rather than a channel that is forever OFF AIR. Re-adding a
 * removed feed puts it back rather than failing on the unique key.
 */
export const addRssSource = async (viewer: NonNullable<Viewer>, url: string) => {
  if (db === undefined) {
    return;
  }

  const feed = await fetchFeed(url);
  const key = `rss:${url}`;
  await insertSource(db, viewer.user.id, {
    config: JSON.stringify({ title: feed.title, url }),
    key,
    kind: "rss",
    label: feed.title,
  });
  await db
    .update(source)
    .set({ removedAt: null })
    .where(and(eq(source.userId, viewer.user.id), eq(source.key, key)));
};

export const removeSource = async (viewer: NonNullable<Viewer>, sourceId: string) => {
  if (db === undefined) {
    return;
  }

  await db
    .update(source)
    .set({ removedAt: Date.now() })
    .where(and(eq(source.id, sourceId), eq(source.userId, viewer.user.id)));
};

/** Ids not in `order` keep their positions; the ones given are renumbered from 1. */
export const reorderSources = async (viewer: NonNullable<Viewer>, order: string[]) => {
  if (db === undefined) {
    return;
  }

  const database = db;

  await Promise.all(
    order.map(
      async (sourceId, index) =>
        await database
          .update(source)
          .set({ position: index + 1 })
          .where(and(eq(source.id, sourceId), eq(source.userId, viewer.user.id))),
    ),
  );
};
