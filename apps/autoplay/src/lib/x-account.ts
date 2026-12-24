import { setTimeout as sleep } from "node:timers/promises";
import { and, eq } from "drizzle-orm";

import { db } from "#/db/drizzle-client.ts";
import { account } from "#/db/drizzle-schema.ts";
import { env } from "#/lib/env.ts";
import type { TokenGrant } from "#/lib/x-api.ts";
import { refreshXToken } from "#/lib/x-api.ts";

const EXPIRY_MARGIN_MS = 60_000;
const PAUSE_MS = 250;
const SAVE_TRIES = 4;

// WARNING: keep this well over SAVE_TRIES: a refused request has to outwait every try the one that holds the new grant may need to save it.
const RENEWAL_CHECKS = SAVE_TRIES * 2;

interface XAccount {
  accessToken: string;
  xUserId: string;
}

type Database = NonNullable<typeof db>;

const renewedElsewhere: (
  database: Database,
  id: string,
  spent: string,
  checks: number,
) => Promise<XAccount | null> = async (database, id, spent, checks) => {
  const [row] = await database.select().from(account).where(eq(account.id, id)).limit(1);

  if (row === undefined || row.accessToken === null) {
    return null;
  }

  if (row.refreshToken !== spent) {
    return { accessToken: row.accessToken, xUserId: row.accountId };
  }

  if (checks <= 1) {
    return null;
  }

  await sleep(PAUSE_MS);

  return await renewedElsewhere(database, id, spent, checks - 1);
};

// WARNING: X has already killed the `spent` refresh token by now, so a grant that isn't saved costs the user a new sign-in.
const saveGrant: (
  database: Database,
  id: string,
  spent: string,
  grant: TokenGrant,
  tries: number,
) => Promise<void> = async (database, id, spent, grant, tries) => {
  try {
    await database
      .update(account)
      .set({
        accessToken: grant.accessToken,
        accessTokenExpiresAt: new Date(grant.expiresAt),
        refreshToken: grant.refreshToken ?? spent,
        updatedAt: new Date(),
      })
      .where(and(eq(account.id, id), eq(account.refreshToken, spent)));
  } catch (error) {
    if (tries <= 1) {
      throw error;
    }

    await sleep(PAUSE_MS);
    await saveGrant(database, id, spent, grant, tries - 1);
  }
};

export const freshXAccount = async (userId: string, database = db) => {
  if (
    database === undefined ||
    env.X_CLIENT_ID === undefined ||
    env.X_CLIENT_SECRET === undefined
  ) {
    return null;
  }

  const rows = await database
    .select()
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "twitter")))
    .limit(1);

  const [row] = rows;

  if (row === undefined || row.accessToken === null) {
    return null;
  }

  const expiresAt = row.accessTokenExpiresAt?.getTime();
  const usable = expiresAt === undefined || expiresAt > Date.now() + EXPIRY_MARGIN_MS;

  if (usable) {
    return { accessToken: row.accessToken, xUserId: row.accountId } satisfies XAccount | null;
  }

  if (row.refreshToken === null) {
    return null;
  }

  const { refreshToken } = row;

  let grant: TokenGrant;

  try {
    grant = await refreshXToken(env.X_CLIENT_ID, env.X_CLIENT_SECRET, refreshToken);
  } catch {
    return await renewedElsewhere(database, row.id, refreshToken, RENEWAL_CHECKS);
  }

  try {
    await saveGrant(database, row.id, refreshToken, grant, SAVE_TRIES);
  } catch (error) {
    console.error("[x-account] save:", error);
  }

  return { accessToken: grant.accessToken, xUserId: row.accountId } satisfies XAccount | null;
};
