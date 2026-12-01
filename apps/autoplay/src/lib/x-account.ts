import { and, eq } from "drizzle-orm";

import { db } from "#/db/drizzle-client.ts";
import { account } from "#/db/drizzle-schema.ts";
import { env } from "#/lib/env.ts";
import { refreshXToken } from "#/lib/x-api.ts";

const EXPIRY_MARGIN_MS = 60_000;

interface XAccount {
  accessToken: string;
  xUserId: string;
}

export const freshXAccount = async (userId: string) => {
  if (db === undefined || env.X_CLIENT_ID === undefined || env.X_CLIENT_SECRET === undefined) {
    return null;
  }

  const rows = await db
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

  let grant: Awaited<ReturnType<typeof refreshXToken>>;

  try {
    grant = await refreshXToken(env.X_CLIENT_ID, env.X_CLIENT_SECRET, row.refreshToken);
    await db
      .update(account)
      .set({
        accessToken: grant.accessToken,
        accessTokenExpiresAt: new Date(grant.expiresAt),
        refreshToken: grant.refreshToken ?? row.refreshToken,
        updatedAt: new Date(),
      })
      .where(eq(account.id, row.id));
  } catch {
    return null;
  }

  return { accessToken: grant.accessToken, xUserId: row.accountId } satisfies XAccount | null;
};
