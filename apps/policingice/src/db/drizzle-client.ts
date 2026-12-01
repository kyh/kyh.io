import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

import { env, requireDatabaseUrl } from "@/lib/env";
import { relations } from "./drizzle-relations";

export const client = createClient({
  authToken: env.TURSO_AUTH_TOKEN,
  url: requireDatabaseUrl(),
});

export const db = drizzle({ client, relations });
