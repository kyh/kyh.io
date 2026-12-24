import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/payload/sqlite";

import { client, db } from "#/db/drizzle-client.ts";
import * as schema from "#/db/drizzle-schema.ts";

import { auth } from "./auth.ts";
import { makeAdmin } from "./make-admin.ts";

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

const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((value) => value.split(";", 1)[0])
    .join("; ");

const password = "password1234";

const signUp = async (email: string) =>
  await auth.api.signUpEmail({ asResponse: true, body: { email, name: "Stranger", password } });

describe("accounts", () => {
  it("refuses a visitor who signs up over the public auth route", async () => {
    const response = await post("/sign-up/email", {
      email: "visitor@example.com",
      name: "Visitor",
      password,
    });

    assert.equal(response.status, 404);
  });

  it("doesn't let a password account make itself an admin", async () => {
    const email = "stranger@example.com";
    const cookie = cookieOf(await signUp(email));

    const update = await post("/update-user", { isAdmin: true, name: "Admin" }, cookie);

    const stranger = await db.query.user.findFirst({ where: { email } });

    assert.notEqual(cookie, "");
    assert.equal(update.status, 400);
    assert.equal(stranger?.isAdmin, false);
  });

  it("refuses a login that isn't an admin's, and leaves the visitor's session alone", async () => {
    const email = "refused@example.com";
    await signUp(email);
    const visitor = cookieOf(await post("/sign-in/anonymous", {}));

    const signIn = await post("/sign-in/email", { email, password }, visitor);
    const session = await auth.api.getSession({ headers: new Headers({ cookie: visitor }) });

    assert.equal(signIn.status, 403);
    assert.deepEqual(signIn.headers.getSetCookie(), []);
    assert.equal(session?.user.isAnonymous, true);
  });

  it("locks out whoever made an account before it becomes an admin", async () => {
    const email = "owner@example.com";
    const cookie = cookieOf(await signUp(email));

    await makeAdmin({ email, name: "Owner", password: "a new password" });

    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    const oldPassword = await post("/sign-in/email", { email, password });
    const newPassword = await post("/sign-in/email", { email, password: "a new password" });
    const owner = await db.query.user.findFirst({ where: { email } });

    assert.equal(session, null);
    assert.equal(oldPassword.status, 401);
    assert.equal(newPassword.status, 200);
    assert.equal(owner?.isAdmin, true);
  });
});
