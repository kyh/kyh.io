import assert from "node:assert/strict";
import test from "node:test";

import { HOOK, KNOTS_PER_SPAN, SPAN } from "./lights.ts";
import { createStrand, drag, grab, isBusy, looseCount, release, step, STEP_MS } from "./strand.ts";

const FLOOR = 700;

const strandOf = () => createStrand({ floor: FLOOR, reduced: false, spans: 4, width: 4 * SPAN });

const run = (strand: ReturnType<typeof strandOf>, steps: number, from = 0) => {
  for (let index = 0; index < steps; index += 1) {
    step(strand, from + index * STEP_MS);
  }

  return from + steps * STEP_MS;
};

const pullTo = (strand: ReturnType<typeof strandOf>, x: number, toY: number, from: number) => {
  let now = from;

  for (let y = 20; y <= toY; y += 10) {
    drag(strand, x, y, now);
    now = run(strand, 2, now);
  }

  return now;
};

test("left alone, the strand hangs as it was strung", () => {
  const strand = strandOf();
  const before = strand.knots.map(({ x, y }) => ({ x, y }));
  run(strand, 240);

  for (const [index, knot] of strand.knots.entries()) {
    const was = before[index];
    assert.ok(was);
    assert.ok(Math.hypot(knot.x - was.x, knot.y - was.y) < 2.5, `knot ${index} moved`);
  }
});

test("pulling the wire down hard enough pulls it off a hook beside it, and it falls", () => {
  const strand = strandOf();
  const middle = strand.knots[KNOTS_PER_SPAN + KNOTS_PER_SPAN / 2 + 1];
  assert.ok(middle);
  assert.ok(grab(strand, middle.x, middle.y));
  const now = pullTo(strand, middle.x, 220, 0);

  assert.ok(looseCount(strand) >= 1);
  release(strand);
  run(strand, 360, now);

  const off = strand.hooks.find(({ loose }) => loose);
  const knot = off ? strand.knots[off.knot] : undefined;
  assert.ok(knot && knot.y > HOOK + 60, `the wire off its hook hangs low: ${knot?.y}`);
});

test("the wire keeps its length as it falls", () => {
  const strand = strandOf();
  const middle = strand.knots[KNOTS_PER_SPAN + 3];
  assert.ok(middle);
  grab(strand, middle.x, middle.y);
  const now = pullTo(strand, middle.x, 300, 0);
  release(strand);
  run(strand, 240, now);

  for (const [index, knot] of strand.knots.entries()) {
    const before = strand.knots[index - 1];

    if (before) {
      const length = Math.hypot(knot.x - before.x, knot.y - before.y);
      assert.ok(Math.abs(length - knot.rest) < knot.rest * 0.15, `link ${index} is ${length}`);
    }
  }
});

test("carried to a loose hook and let go, the wire goes back on it", () => {
  const strand = strandOf();
  const middle = strand.knots[KNOTS_PER_SPAN + 3];
  assert.ok(middle);
  grab(strand, middle.x, middle.y);
  let now = pullTo(strand, middle.x, 220, 0);
  release(strand);
  now = run(strand, 240, now);

  const hook = strand.hooks.find(({ loose }) => loose);
  const knot = hook ? strand.knots[hook.knot] : undefined;
  const wasLoose = looseCount(strand);
  assert.ok(hook && knot);
  assert.ok(grab(strand, knot.x, knot.y));
  drag(strand, hook.x, hook.y + 8, now);
  release(strand);
  assert.ok(isBusy(strand));
  run(strand, 60, now);

  assert.equal(hook.loose, false);
  assert.equal(looseCount(strand), wasLoose - 1);
  assert.equal(knot.x, hook.x);
  assert.equal(knot.y, hook.y);
});

test("a long pull down strips every hook on screen, one by one", () => {
  const strand = createStrand({ floor: FLOOR, reduced: false, spans: 6, width: 3 * SPAN });
  const middle = strand.knots[KNOTS_PER_SPAN + 3];
  assert.ok(middle);
  grab(strand, middle.x, middle.y);
  const now = pullTo(strand, middle.x, 600, 0);
  run(strand, 120, now);

  const onScreen = strand.hooks.filter(({ x }) => x <= 3 * SPAN);
  assert.ok(onScreen.every(({ loose }) => loose));
  assert.ok(strand.hooks.filter(({ x }) => x > 3 * SPAN).every(({ loose }) => !loose));
});

test("a bulb pressed and let go without moving was tapped", () => {
  const strand = strandOf();
  const bulb = strand.swings.at(2);
  const knot = bulb ? strand.knots[bulb.knot] : undefined;
  assert.ok(knot);
  assert.ok(grab(strand, knot.x, knot.y, 2));
  assert.deepEqual(release(strand), { tapped: 2 });
  assert.equal(looseCount(strand), 0);
});
