import assert from "node:assert/strict";
import test from "node:test";

import type { Show } from "./show.ts";
import { createShow, flamesOf, isUp, lay, light, resize, stepShow } from "./show.ts";

const WIDTH = 1200;
const HEIGHT = 800;
const FRAME = 1 / 60;

const until = (show: Show, done: (show: Show) => boolean, most = 60) => {
  const shots = [];
  const end = show.time + most;

  while (!done(show) && show.time < end) {
    shots.push(...stepShow(show, FRAME));
  }

  assert.ok(done(show), `still ${show.phase} after ${most}s`);

  return shots;
};

const ready = (width = WIDTH, seed = 1) => {
  const show = createShow(width, HEIGHT, seed);
  until(show, ({ phase }) => phase === "ready");

  return show;
};

const isOver = ({ phase }: Show) => phase === "over";

test("nothing fires until the fuse is lit, and it can't be lit until it's laid", () => {
  const show = createShow(WIDTH, HEIGHT);

  assert.equal(light(show, 0), false);
  until(show, ({ phase }) => phase === "ready");

  for (let step = 0; step < 300; step += 1) {
    assert.deepEqual(stepShow(show, FRAME), []);
  }

  assert.equal(light(show, 0), true);
  assert.equal(light(show, WIDTH), false);
});

test("the flame fires each tube as it reaches it, left to right", () => {
  const show = ready();
  light(show, 0);

  const firsts = until(show, isOver).filter(({ tube }, index, all) =>
    all.slice(0, index).every((shot) => shot.tube !== tube),
  );

  const order = firsts.filter(({ tube }) => !tube.held).map(({ tube }) => tube.x);
  assert.equal(firsts.length, show.tubes.length);
  assert.deepEqual(
    order,
    order.toSorted((a, b) => a - b),
  );
});

test("lit from the page's other edge, it burns the other way", () => {
  const show = ready();
  light(show, WIDTH + 30);
  assert.deepEqual(flamesOf(show), [WIDTH]);

  const [first] = until(show, isOver);
  assert.equal(
    first?.tube,
    show.tubes.findLast(({ held }) => !held),
  );
});

test("lit part way along, it burns both ways, and every tube still fires", () => {
  const show = ready();
  light(show, 700);
  stepShow(show, FRAME);
  assert.equal(flamesOf(show).length, 2);
  until(show, isOver);
  assert.ok(show.tubes.every(({ fired }) => fired > 0));
});

test("the held tubes wait for the whole fuse, then go up together, a willow last", () => {
  for (const from of [0, WIDTH]) {
    const show = ready();
    light(show, from);
    const shots = until(show, isOver);
    const held = shots.filter(({ tube }) => tube.held && tube.fired > 0);
    const start = show.allLit ?? 0;

    assert.ok(held.length > 2);
    assert.ok(held.every(({ climb }) => climb.at > start && climb.at < start + 2.5));
    assert.equal(shots.at(-1)?.climb.kind, "willow");
  }
});

test("the willow has a side of the page to itself, whatever the seed", () => {
  for (const width of [390, 1000, WIDTH, 1512]) {
    for (let seed = 1; seed <= 25; seed += 1) {
      const show = ready(width, seed);
      light(show, seed % 2 === 0 ? 0 : width);
      const shots = until(show, isOver);
      const willow = shots.at(-1)?.climb;
      const finale = shots.filter(({ climb, tube }) => tube.held && climb.kind !== "pop");

      assert.equal(willow?.kind, "willow");
      assert.ok(
        ((willow?.toX ?? 0) - width / 2) * show.finale > width * (width < 640 ? 0.14 : 0.28),
      );

      for (const { climb } of finale.slice(0, -1)) {
        assert.ok((climb.toX - width / 2) * show.finale < 0);
      }
    }
  }
});

test("a shell leaves the way its tube leans, never far from upright", () => {
  for (const width of [390, 1000, 1512, 2560]) {
    for (let seed = 1; seed <= 25; seed += 1) {
      const show = ready(width, seed);
      light(show, 0);

      for (const { climb, tube } of until(show, isOver)) {
        if (tube.kind === "mortar") {
          const way = Math.atan2(climb.toX - tube.x, 2 * (HEIGHT - climb.toY));
          assert.ok(Math.abs(way - tube.tilt) < 0.04, `${width}: ${way} from ${tube.tilt}`);
          assert.ok(Math.abs(tube.tilt) < 0.46, `${width}: ${tube.tilt}`);
        }
      }
    }
  }
});

test("it runs out, on a phone or a wide screen, and waits for a fresh rack", () => {
  for (const width of [360, 1200, 2560]) {
    const show = ready(width);
    const from = show.time;
    light(show, 0);
    until(show, isOver);
    const took = show.time - from;
    assert.ok(took > 10 && took < 36, `${width}: ${took}`);

    const shots = until(show, (now) => !isUp(now));
    assert.equal(shots.length, 0);

    lay(show);
    until(show, ({ phase }) => phase === "ready");
    assert.ok(show.tubes.every(({ fired }) => fired === 0));
  }
});

test("shells open high, and off the page's column of text", () => {
  const show = ready();
  light(show, 0);

  for (const { climb } of until(show, isOver)) {
    if (climb.kind !== "pop") {
      assert.ok(climb.toY < HEIGHT * 0.45 && climb.toY > HEIGHT * 0.1);
      assert.ok(Math.abs(climb.toX - WIDTH / 2) > 200, `${climb.toX}`);
    }
  }
});

test("a long pause (a hidden tab) burns the fuse a moment, not all at once", () => {
  const show = ready();
  light(show, 0);
  stepShow(show, 30);
  assert.ok((flamesOf(show)[0] ?? WIDTH) < 10);
});

test("the page changing size takes the rack with it", () => {
  const show = ready();
  light(show, 0);
  until(show, ({ burnt }) => (burnt?.right ?? 0) > 300);
  const share = (show.burnt?.right ?? 0) / WIDTH;
  resize(show, 600, 700);
  assert.ok(Math.abs((show.burnt?.right ?? 0) / 600 - share) < 0.001);
  assert.ok(show.tubes.every(({ x }) => x < 600));
  until(show, isOver);
});
