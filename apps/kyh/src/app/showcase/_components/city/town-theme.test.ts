import assert from "node:assert/strict";
import test from "node:test";

import type { CityProject } from "./draw-landmarks.ts";
import { projects } from "#/lib/data.ts";
import type { ThemeId } from "#/themes/index.ts";
import { THEMES } from "#/themes/index.ts";
import { TOWNS } from "#/themes/towns.ts";
import { drawBlimp } from "./blimp.ts";
import { houseCells, parkOf, plazaOf } from "./draw-blocks.ts";
import { planEntries } from "./draw-landmarks.ts";
import { planCity } from "./plan.ts";
import { openSpots } from "./open-spots.ts";
import { decorSteps } from "./town-theme.ts";
import { createSketch, FLANK_ON, viewAt } from "./sketch.ts";
import { finish } from "./steps.ts";

const cityProjects: CityProject[] = projects.map((project) => ({
  description: project.description,
  favicon: project.favicon,
  kind: project.type,
  slug: project.slug,
  title: project.title,
  url: project.url,
}));

const plan = planCity(planEntries(cityProjects));

const decorated = (theme: ThemeId) => {
  const sketch = createSketch();
  finish(decorSteps(sketch, plan, theme));

  return sketch;
};

test("every theme but the default puts something out, and the default nothing", () => {
  for (const { id } of THEMES) {
    const sketch = decorated(id);
    const drawn = sketch.faces.size + sketch.lines.size;
    assert.equal(drawn > 0, id !== "classic", id);
    assert.equal(Object.keys(TOWNS[id]).length > 0, id !== "classic", id);
    assert.equal(TOWNS[id].blimp !== undefined, id !== "classic", id);
  }
});

test("a theme's decorations are the same every time they're drawn", () => {
  const first = decorated("halloween");
  const again = decorated("halloween");
  assert.deepEqual([...first.faces], [...again.faces]);
  assert.deepEqual([...first.lines], [...again.lines]);
});

test("decorations draw whole triangles and segments, every number finite", () => {
  for (const { id } of THEMES) {
    const sketch = decorated(id);

    for (const positions of sketch.faces.values()) {
      assert.equal(positions.length % 9, 0, id);
      assert.ok(positions.every(Number.isFinite), id);
    }

    for (const { positions } of sketch.lines.values()) {
      assert.equal(positions.length % 6, 0, id);
      assert.ok(positions.every(Number.isFinite), id);
    }
  }
});

test("each cottage gets a porch, and a garden's spot keeps clear of its tree and bush", () => {
  const spots = openSpots(plan);
  const houses = plan.blocks.filter((block) => block.use === "houses");
  const cells = houses.flatMap((block) => houseCells(block));
  assert.equal(spots.porch.length, cells.filter((cell) => "house" in cell).length);
  const lawns = cells.flatMap((cell) => ("tree" in cell ? [cell] : []));
  assert.equal(spots.yard.length, lawns.length);

  for (const [index, [x, z]] of spots.yard.entries()) {
    const lawn = lawns[index];
    assert.ok(lawn);
    assert.ok(Math.hypot(x - lawn.tree.x, z - lawn.tree.z) > 0.3, "under a tree");

    if (lawn.bush) {
      assert.ok(Math.hypot(x - lawn.bush[0], z - lawn.bush[1]) > 0.2, "in a bush");
    }

    assert.ok(
      x > lawn.lot.x &&
        x < lawn.lot.x + lawn.lot.w &&
        z > lawn.lot.z &&
        z < lawn.lot.z + lawn.lot.d,
    );
  }
});

test("the shore spots ring the pond, out of the water", () => {
  const ponds = plan.blocks.filter((block) => block.use === "park" && parkOf(block).style === 0);
  const spots = openSpots(plan);
  assert.equal(spots.shore.length, ponds.length * 8);

  for (const [x, z] of spots.shore) {
    const near = ponds
      .map((block) => parkOf(block).pond)
      .find((pond) => Math.hypot((x - pond.x) / pond.rx, (z - pond.z) / pond.rz) < 1.3);

    assert.ok(near, "by a pond");
    assert.ok(Math.hypot((x - near.x) / near.rx, (z - near.z) / near.rz) > 1, "in the water");
  }
});

test("the square's fountain is the one spot for a theme's giant piece", () => {
  const squares = plan.blocks.filter((block) => block.use === "plaza");
  assert.deepEqual(
    openSpots(plan).centerpiece,
    squares.map((block) => {
      const { cx, cz } = plazaOf(block);

      return [cx, cz];
    }),
  );
});

test("every theme's blimp and flyer draw something in every view", () => {
  for (let heading = 0; heading < 4; heading += 1) {
    const view = viewAt(heading);

    for (const { id } of THEMES) {
      const { blimp, flyer, lights } = TOWNS[id];

      if (blimp) {
        const turned = FLANK_ON + (heading * Math.PI) / 2;
        const sketch = drawBlimp({ heading: turned, lights, look: blimp }, view, [view]);
        assert.ok(sketch.faces.size > 0 && sketch.signs.length === 1, id);
      }

      if (flyer) {
        assert.ok(flyer((heading * Math.PI) / 2, view, [view]).faces.size > 0, id);
      }
    }
  }
});
