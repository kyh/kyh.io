import assert from "node:assert/strict";
import test from "node:test";

import { alongTail, nearestOn, tailIn } from "./tail.ts";

const TAIL = tailIn(190);

test("the fuse is reached from anywhere along it, not only its loose end", () => {
  for (const share of [0, 0.25, 0.5, 0.75, 1]) {
    const { x, y } = alongTail(TAIL, share);
    const nearest = nearestOn(TAIL, { x, y });

    assert.equal(nearest.far, 0);
    assert.ok(Math.abs(nearest.share - share) < 0.02);
  }
});

test("a point up in the air is as far off as it looks", () => {
  const { x, y } = alongTail(TAIL, 0.25);

  assert.ok(nearestOn(TAIL, { x, y: y - 60 }).far > 50);
});
