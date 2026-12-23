import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/payload/sqlite";

import { client, db } from "#/db/drizzle-client.ts";
import * as schema from "#/db/drizzle-schema.ts";
import type { VoteType } from "#/db/drizzle-schema.ts";

import { castVote } from "./votes.ts";

const statements = await generateMigration(
  await generateDrizzleJson({}),
  await generateDrizzleJson(schema),
);

await client.batch(statements, "write");

const incidentId = 1;

const cast = async (sessionId: string, type: VoteType) =>
  await castVote({ incidentId, sessionId, type });

const tally = async () => {
  const { justifiedCount: justified, unjustifiedCount: unjustified } = schema.incidents;
  const counts = await db.select({ justified, unjustified }).from(schema.incidents);
  const { sessionId, type } = schema.votes;
  const rows = await db.select({ sessionId, type }).from(schema.votes);

  return { counts: counts[0], votes: rows.map((row) => `${row.sessionId} ${row.type}`).toSorted() };
};

beforeEach(async () => {
  await db.delete(schema.incidents);
  await db
    .insert(schema.incidents)
    .values({ id: incidentId, justifiedCount: 4, unjustifiedCount: 40 });
});

describe("castVote", () => {
  it("adds a vote, switches it, and takes it back, on top of counts no vote stands behind", async () => {
    assert.equal(await cast("ann", "unjustified"), "added");
    assert.deepEqual(await tally(), {
      counts: { justified: 4, unjustified: 41 },
      votes: ["ann unjustified"],
    });

    assert.equal(await cast("ann", "justified"), "switched");
    assert.equal(await cast("bob", "justified"), "added");
    assert.deepEqual(await tally(), {
      counts: { justified: 6, unjustified: 40 },
      votes: ["ann justified", "bob justified"],
    });

    assert.equal(await cast("ann", "justified"), "removed");
    assert.deepEqual(await tally(), {
      counts: { justified: 5, unjustified: 40 },
      votes: ["bob justified"],
    });
  });

  it("counts requests that overlap as if they came one after another", async () => {
    await Promise.all([cast("ann", "unjustified"), cast("ann", "unjustified")]);
    assert.deepEqual(await tally(), { counts: { justified: 4, unjustified: 40 }, votes: [] });

    await cast("ann", "unjustified");
    await Promise.all([
      cast("ann", "unjustified"),
      cast("ann", "justified"),
      cast("ann", "justified"),
    ]);
    assert.deepEqual(await tally(), { counts: { justified: 4, unjustified: 40 }, votes: [] });
  });
});
