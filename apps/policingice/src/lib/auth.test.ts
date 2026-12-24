import assert from "node:assert/strict";
import { it } from "node:test";

import { auth } from "./auth.ts";

it("refuses a visitor who signs up over the public auth route", async () => {
  const response = await auth.handler(
    new Request("http://localhost:3000/api/auth/sign-up/email", {
      body: JSON.stringify({
        email: "visitor@example.com",
        name: "Visitor",
        password: "password1234",
      }),
      headers: { "content-type": "application/json", origin: "http://localhost:3000" },
      method: "POST",
    }),
  );

  assert.equal(response.status, 404);
});
