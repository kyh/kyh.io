import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/payload/sqlite";
import { eq } from "drizzle-orm";

import { db } from "#/db/client.ts";
import * as schema from "#/db/schema.ts";

import { saveRun } from "./standings.ts";

const posted = { coins: 1, name: "kai", seconds: 90, tokens: 4200 };

before(async () => {
  const statements = await generateMigration(
    await generateDrizzleJson({}),
    await generateDrizzleJson(schema),
  );

  await db.$client.batch(statements, "write");
});

describe("saveRun", () => {
  it("keeps a poster to twenty runs, however close together they arrive", async () => {
    const together = await Promise.all(
      Array.from({ length: 60 }, async () => await saveRun(posted, "busy")),
    );

    assert.equal(together.filter((rank) => rank !== null).length, 20);
    assert.equal(await saveRun(posted, "busy"), null);
    assert.equal(await saveRun(posted, "someone else"), 1);
    const { coins, name, seconds, tokens } = schema.run;

    const rows = await db
      .select({ coins, name, seconds, tokens })
      .from(schema.run)
      .where(eq(schema.run.poster, "someone else"));

    assert.deepEqual(rows, [posted]);
  });
});
