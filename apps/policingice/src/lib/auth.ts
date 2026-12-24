import { cache } from "react";
import { headers } from "next/headers.js";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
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
  // WARNING: any account with a password is an admin, so only scripts/create-admin.ts may make one.
  disabledPaths: ["/sign-up/email"],
  emailAndPassword: {
    enabled: true,
  },
  plugins: [anonymous(), nextCookies()],
});

export type Auth = typeof auth;

export type Session = Auth["$Infer"]["Session"];

export const getSession = cache(
  async () => await auth.api.getSession({ headers: await headers() }),
);
