import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/payload/sqlite";

import { client, db } from "#/db/drizzle-client.ts";
import * as schema from "#/db/drizzle-schema.ts";

import { auth } from "./auth.ts";

const statements = await generateMigration(
  await generateDrizzleJson({}),
  await generateDrizzleJson(schema),
);

await client.batch(statements, "write");

const post = async (path: string, body: Record<string, boolean | string>, cookie = "") =>
  await auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", cookie, origin: "http://localhost:3000" },
      method: "POST",
    }),
  );

const password = "password1234";

describe("accounts", () => {
  it("refuses a visitor who signs up over the public auth route", async () => {
    const response = await post("/sign-up/email", {
      email: "visitor@example.com",
      name: "Visitor",
      password,
    });

    assert.equal(response.status, 404);
  });

  it("doesn't make a password account an admin, or let it make itself one", async () => {
    const email = "stranger@example.com";
    await auth.api.signUpEmail({ body: { email, name: "Stranger", password } });

    const signIn = await post("/sign-in/email", { email, password });
    const cookie = signIn.headers.getSetCookie().map((value) => value.split(";", 1)[0]);
    const update = await post("/update-user", { isAdmin: true, name: "Admin" }, cookie.join("; "));

    const stranger = await db.query.user.findFirst({ where: { email } });

    assert.equal(signIn.status, 200);
    assert.equal(update.status, 400);
    assert.equal(stranger?.isAdmin, false);
  });
});
