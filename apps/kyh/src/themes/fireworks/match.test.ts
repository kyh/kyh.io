import assert from "node:assert/strict";
import test from "node:test";

import { createMatch, gripOf, handFor, headOf, putBack, STRIKE, stepMatch, take } from "./match.ts";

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

test("one taken dry stays unlit until it can strike", () => {
  const match = createMatch(REST);
  take(match, REST);

  assert.equal(pull(match, true), 0);
  assert.equal(match.lit, null);
  assert.equal(pull(match, false), 1);
});

test("one let go of before it left its box can be taken again", () => {
  const match = createMatch(REST);
  take(match, REST);

  assert.equal(putBack(match), true);
  assert.equal(match.state, "boxed");
  take(match, REST);
  pull(match, false);
  assert.equal(putBack(match), false);
});

test("a held match has its head where the hand brings it", () => {
  const match = createMatch(REST);
  const end = { x: 128, y: 120 };
  take(match, REST);

  for (let step = 0; step < 180; step += 1) {
    stepMatch(match, {
      dry: false,
      floor: 180,
      hand: handFor(end),
      near: true,
      rest: REST,
      seconds: 1 / 60,
    });
  }

  const head = headOf(match);
  const grip = gripOf(match);
  const hand = handFor(end);
  assert.ok(Math.hypot(head.x - end.x, head.y - end.y) < 1);
  assert.ok(Math.hypot(grip.x - hand.x, grip.y - hand.y) < 1);
});
