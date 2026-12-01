import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

import { env, requireDatabaseUrl } from "#/lib/env.ts";
import { relations } from "./drizzle-relations.ts";

export const client = createClient({
  authToken: env.TURSO_AUTH_TOKEN,
  url: requireDatabaseUrl(),
});

export const db = drizzle({ client, relations });
