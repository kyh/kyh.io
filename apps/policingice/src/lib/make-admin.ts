import { eq } from "drizzle-orm";

import { db } from "#/db/drizzle-client.ts";
import { user } from "#/db/drizzle-schema.ts";

import { auth } from "./auth.ts";

interface AdminAccount {
  email: string;
  name: string;
  password: string;
}

/**
 * Makes the account with this email an admin, creating it if there is none. An account that exists
 * gets the new password and is signed out everywhere: sign-up never verified emails, so whoever
 * made it may not own the address.
 */
export const makeAdmin = async ({ email, name, password }: AdminAccount) => {
  const { internalAdapter, password: passwords } = await auth.$context;

  if (password.length < passwords.config.minPasswordLength) {
    throw new Error(`The password needs ${passwords.config.minPasswordLength} characters or more`);
  }

  const existing = await internalAdapter.findUserByEmail(email.toLowerCase());

  if (!existing) {
    const created = await auth.api.signUpEmail({ body: { email, name, password } });
    await db.update(user).set({ isAdmin: true }).where(eq(user.id, created.user.id));

    return "created";
  }

  const userId = existing.user.id;
  const hash = await passwords.hash(password);

  await ((await internalAdapter.findCredentialAccount(userId))
    ? internalAdapter.updatePassword(userId, hash)
    : internalAdapter.linkAccount({
        accountId: userId,
        password: hash,
        providerId: "credential",
        userId,
      }));

  await internalAdapter.deleteUserSessions(userId);
  await db.update(user).set({ isAdmin: true }).where(eq(user.id, userId));

  return "updated";
};
