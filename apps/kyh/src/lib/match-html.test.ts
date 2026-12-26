import assert from "node:assert/strict";
import test from "node:test";

import { buildMatchHtml } from "./match-html.ts";

test("the match window holds what the page that opens it draws on, and stays out of search", () => {
  const html = buildMatchHtml();

  for (const part of ["<canvas", "<button", 'role="status"', 'content="noindex"', "takeMatch"]) {
    assert.ok(html.includes(part), part);
  }
});
