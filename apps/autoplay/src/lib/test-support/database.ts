import { createClient } from "@libsql/client";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/payload/sqlite";
import { drizzle } from "drizzle-orm/libsql";

import { relations } from "#/db/drizzle-relations.ts";
import * as schema from "#/db/drizzle-schema.ts";

/** An empty in-memory database with the app's tables. */
export const localDatabase = async () => {
  const client = createClient({ url: ":memory:" });

  const statements = await generateMigration(
    await generateDrizzleJson({}),
    await generateDrizzleJson(schema),
  );

  await client.batch(statements, "write");

  return drizzle({ client, relations });
};
