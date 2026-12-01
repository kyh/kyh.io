import assert from "node:assert/strict";
import test from "node:test";

import type { Built } from "./render.ts";
import type { Object3D } from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";

import type { StartAt } from "./grow.ts";
import { BUILT, raise } from "./grow.ts";
import { WALLS } from "./palette.ts";
import { build, createMaterials, isMesh } from "./render.ts";
import { schemeOf } from "./town-theme.ts";
import { box, createSketch, part } from "./sketch.ts";

const stampOf = (object: Object3D) => {
  if (object instanceof LineSegments2) {
    return object.geometry.getAttribute("instanceBuildAt");
  }

  return isMesh(object) ? object.geometry.getAttribute("buildAt") : null;
};

const stamps = (built: Built) => {
  const starts = new Set<number>();
  built.group.traverse((object) => {
    const at = stampOf(object);

    if (isMesh(object)) {
      assert.ok(at !== null, "stamped");
    }

    if (at !== null) {
      for (let index = 0; index < at.count; index += 1) {
        starts.add(at.getX(index));
      }
    }
  });

  return starts;
};

const westThenEast: StartAt = (x) => (x < 5 ? 1 : 2);

const twoBoxes = () => {
  const sketch = createSketch();
  box(sketch, { colors: WALLS, d: 1, h: 1, w: 1, x: 2, y: 0, z: 2 });
  const piece = part(sketch, "piece", [10, 1, 2]);
  box(piece, { colors: WALLS, d: 0.5, h: 0.5, w: 0.5, x: 0, y: 0, z: 0 });

  return build(sketch, createMaterials(schemeOf({ theme: "classic", time: "day" })));
};

test("every face and ink line is stamped with the start of where it stands, a part by its place in town", () => {
  assert.deepEqual(
    [...stamps(raise(twoBoxes(), westThenEast))].toSorted((a, b) => a - b),
    [1, 2],
  );
});

test("what's never built is stamped as built long ago", () => {
  assert.deepEqual([...stamps(raise(twoBoxes(), BUILT))], [BUILT(0, 0)]);
});
