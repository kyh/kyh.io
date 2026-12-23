import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, beforeEach, describe, it } from "node:test";
import { text } from "node:stream/consumers";
import { sql } from "drizzle-orm";

import { account, user } from "#/db/drizzle-schema.ts";
import { localDatabase } from "./test-support/database.ts";
import { pointXApiAt } from "./test-support/env.ts";

// WARNING: like X, each refresh token works once and the answer carries the only one that works next.
const x = { accepts: "refresh-0", refusals: 0, refreshes: 0 };

let grantHeldUntilRefusal: AbortController | undefined;

const server = createServer((request, response) => {
  void (async () => {
    const sent = new URLSearchParams(await text(request)).get("refresh_token");
    response.setHeader("content-type", "application/json");

    if (sent !== x.accepts) {
      x.refusals += 1;
      response.writeHead(400).end(JSON.stringify({ error: "invalid_grant" }));
      grantHeldUntilRefusal?.abort();

      return;
    }

    x.refreshes += 1;
    x.accepts = `refresh-${x.refreshes}`;

    const grant = {
      access_token: `access-${x.refreshes}`,
      expires_in: 7200,
      refresh_token: x.accepts,
    };

    if (grantHeldUntilRefusal !== undefined) {
      await once(grantHeldUntilRefusal.signal, "abort");
    }

    response.end(JSON.stringify(grant));
  })();
});

server.listen(0, "127.0.0.1");

await once(server, "listening");

const address = server.address();

assert.ok(address instanceof Object);

pointXApiAt(`http://127.0.0.1:${address.port}`);

const { freshXAccount } = await import("./x-account.ts");

after(() => {
  server.close();
});

const expired = async () => {
  const database = await localDatabase();
  const then = new Date(0);

  await database.insert(user).values({
    createdAt: then,
    email: "ann@x.invalid",
    emailVerified: false,
    id: "ann",
    name: "Ann",
    updatedAt: then,
  });

  await database.insert(account).values({
    accessToken: "access-0",
    accessTokenExpiresAt: then,
    accountId: "x-ann",
    createdAt: then,
    id: "grant",
    providerId: "twitter",
    refreshToken: "refresh-0",
    updatedAt: then,
    userId: "ann",
  });

  return database;
};

const stored = async (database: Awaited<ReturnType<typeof localDatabase>>) => {
  const [row] = await database.select().from(account);

  return row?.refreshToken;
};

const failSaves = async (database: Awaited<ReturnType<typeof localDatabase>>, times: number) => {
  await database.run(sql`create table fault (saves integer not null)`);
  await database.run(sql`insert into fault values (${times})`);
  await database.run(sql`
    create trigger fail_saves before update on account when (select saves from fault) > 0
    begin
      update fault set saves = saves - 1;
      select raise(fail, 'save lost');
    end
  `);
};

describe("the X grant", () => {
  beforeEach(() => {
    Object.assign(x, { accepts: "refresh-0", refreshes: 0, refusals: 0 });
    grantHeldUntilRefusal = undefined;
  });

  it("serves both of two requests that refresh it at once", async () => {
    const database = await expired();
    grantHeldUntilRefusal = new AbortController();

    const answers = await Promise.all([
      freshXAccount("ann", database),
      freshXAccount("ann", database),
    ]);

    assert.equal(x.refusals, 1);
    assert.deepEqual(
      answers.map((answer) => answer?.accessToken),
      ["access-1", "access-1"],
    );
    assert.equal(await stored(database), x.accepts);
  });

  it("is kept when saving it fails at first", async () => {
    const database = await expired();
    await failSaves(database, 2);
    const answer = await freshXAccount("ann", database);
    assert.equal(answer?.accessToken, "access-1");
    assert.equal(await stored(database), x.accepts);
  });

  it("serves both when the one that refreshed it saves on its last try", async () => {
    const database = await expired();
    await failSaves(database, 3);
    grantHeldUntilRefusal = new AbortController();

    const answers = await Promise.all([
      freshXAccount("ann", database),
      freshXAccount("ann", database),
    ]);

    assert.deepEqual(
      answers.map((answer) => answer?.accessToken),
      ["access-1", "access-1"],
    );
    assert.equal(await stored(database), x.accepts);
  });

  it("still serves the request in hand when it can't be saved at all", async () => {
    const database = await expired();
    await failSaves(database, 1000);
    const answer = await freshXAccount("ann", database);
    assert.equal(answer?.accessToken, "access-1");
  });

  it("is gone once X refuses it", async () => {
    const database = await expired();
    x.accepts = "another";
    assert.equal(await freshXAccount("ann", database), null);
  });
});
