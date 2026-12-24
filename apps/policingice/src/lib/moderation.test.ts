import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/payload/sqlite";

import { client, db } from "#/db/drizzle-client.ts";
import * as schema from "#/db/drizzle-schema.ts";

import { addReport, listForReview, onPublicSite } from "./moderation.ts";

const statements = await generateMigration(
  await generateDrizzleJson({}),
  await generateDrizzleJson(schema),
);

await client.batch(statements, "write");

const publicIds = async () => {
  const rows = await db.query.incidents.findMany({
    columns: { id: true },
    orderBy: { id: "asc" },
    where: onPublicSite,
  });

  return rows.map(({ id }) => id);
};

const reviewIds = async () => {
  const rows = await listForReview();

  return rows.map(({ id }) => id);
};

beforeEach(async () => {
  await db.delete(schema.incidents);
  await db
    .insert(schema.incidents)
    .values([1, 2, 3].map((id) => ({ createdAt: new Date(id * 1000), id })));
});

describe("moderation", () => {
  it("keeps an incident public however many reports it gets, and puts it first for the admin", async () => {
    await Promise.all(
      Array.from({ length: 5 }, async () => {
        await addReport(1);
      }),
    );

    assert.deepEqual(await publicIds(), [1, 2, 3]);
    assert.deepEqual(await reviewIds(), [1, 3, 2]);
  });

  it("takes an incident off the site once the admin hides it, and out of the review queue", async () => {
    await addReport(1);
    await db.update(schema.incidents).set({ status: "hidden" }).where(eq(schema.incidents.id, 1));

    assert.deepEqual(await publicIds(), [2, 3]);
    assert.deepEqual(await reviewIds(), [3, 2, 1]);
  });
});
