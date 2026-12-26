import assert from "node:assert/strict";
import test from "node:test";

import { createMatch, STRIKE, stepMatch, take } from "./match.ts";

const REST = { x: 240, y: 150 } as const;
const OUT = { x: REST.x, y: REST.y - STRIKE * 3 } as const;

const pull = (match: ReturnType<typeof createMatch>, dry: boolean) => {
  const struck = Array.from({ length: 60 }, () =>
    stepMatch(match, { dry, floor: 180, hand: OUT, near: true, rest: REST, seconds: 1 / 60 }),
  );

  return struck.filter(Boolean).length;
};

test("a match strikes once as it leaves its box", () => {
  const match = createMatch(REST);
  take(match, REST);

  assert.equal(pull(match, false), 1);
  assert.notEqual(match.lit, null);
});

test("one taken dry never lights, even if it could have since", () => {
  const match = createMatch(REST);
  take(match, REST);

  assert.equal(pull(match, true), 0);
  assert.equal(pull(match, false), 0);
  assert.equal(match.lit, null);
});
