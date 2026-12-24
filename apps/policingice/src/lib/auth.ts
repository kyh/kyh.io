import { cache } from "react";
import { headers } from "next/headers.js";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { anonymous } from "better-auth/plugins";

import { db } from "#/db/drizzle-client.ts";
import { env } from "#/lib/env.ts";

const resolveBaseUrl = () => {
  if (env.VERCEL_ENV === "production") {
    return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  if (env.VERCEL_ENV === "preview") {
    return `https://${env.VERCEL_URL}`;
  }

  return "http://localhost:3000";
};

const baseUrl = resolveBaseUrl();

export const auth = betterAuth({
  baseURL: baseUrl,
  database: drizzleAdapter(db, {
    provider: "sqlite",
  }),
  databaseHooks: {
    session: {
      create: {
        before: async ({ userId }, context) => {
          if (context?.path !== "/sign-in/email") {
            return;
          }

          const account = await db.query.user.findFirst({ where: { id: userId } });

          if (account?.isAdmin !== true) {
            throw new APIError("FORBIDDEN", { message: "This account isn't an admin." });
          }
        },
      },
    },
  },
  disabledPaths: ["/sign-up/email"],
  emailAndPassword: {
    enabled: true,
  },
  plugins: [anonymous(), nextCookies()],
  user: {
    additionalFields: {
      isAdmin: { defaultValue: false, input: false, required: true, type: "boolean" },
    },
  },
});

export type Auth = typeof auth;

export type Session = Auth["$Infer"]["Session"];

export const getSession = cache(
  async () => await auth.api.getSession({ headers: await headers() }),
);

/** Whether the visitor is signed in to an account that `scripts/create-admin.ts` made an admin. */
export const isAdmin = async () => {
  const session = await getSession();

  return session?.user.isAdmin === true;
};

/** Rejects anyone but an admin. Every admin server action starts with it. */
export const requireAdmin = async () => {
  if (!(await isAdmin())) {
    throw new Error("Unauthorized");
  }
};
