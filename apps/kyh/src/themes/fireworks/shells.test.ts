import assert from "node:assert/strict";
import test from "node:test";

import { createRandom } from "#/lib/random.ts";
import type { Kind } from "./shells.ts";
import { burnOf, carryOf, openShell } from "./shells.ts";

const KINDS = [
  "blossom",
  "crackle",
  "mum",
  "palm",
  "peony",
  "pop",
  "ring",
  "willow",
] as const satisfies readonly Kind[];

const open = (kind: Kind, seed = 3) =>
  openShell({ at: 0, kind, scale: 1, x: 0, y: 0 }, createRandom(seed));

test("every kind of shell throws its stars every way", () => {
  for (const kind of KINDS) {
    const { stars } = open(kind);
    const drift = stars.reduce((sum, { vx }) => sum + vx, 0) / stars.length;
    const pace = Math.max(...stars.map(({ vx, vy }) => Math.hypot(vx, vy)));

    assert.ok(stars.length > 10, kind);
    assert.ok(Math.abs(drift) < pace * 0.15, `${kind} drifts ${drift}`);
  }
});

test("stars leave fast, slow in the air, then sink", () => {
  const burst = open("peony");
  const first = carryOf(burst, 0.2);
  const second = carryOf(burst, 0.4);

  assert.deepEqual(carryOf(burst, 0), { drop: 0, reach: 0 });
  assert.ok(second.reach - first.reach < first.reach);
  assert.ok(second.drop - first.drop > first.drop);
});

test("a star burns until its life's up, and never past its burst's", () => {
  for (const kind of KINDS) {
    const { life, stars, twinkle } = open(kind);

    for (const star of stars) {
      assert.ok(star.life <= life);
      assert.ok(burnOf(star, 0.1, twinkle) > 0.3);
      assert.equal(burnOf(star, star.life, twinkle), 0);
    }
  }
});

test("the same seed throws the same shell", () => {
  assert.deepEqual(open("mum", 9), open("mum", 9));
});
