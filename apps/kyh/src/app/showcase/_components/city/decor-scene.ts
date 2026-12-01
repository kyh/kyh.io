import type { Scene } from "three";

import type { ThemeId } from "#/themes/index.ts";
import type { StartAt } from "./grow.ts";
import type { Scheme } from "./palette.ts";
import type { CityPlan } from "./plan.ts";
import type { Built, Materials } from "./render.ts";
import type { Vec3 } from "./sketch.ts";
import { raise } from "./grow.ts";
import { build } from "./render.ts";
import { decorSteps } from "./town-theme.ts";
import { createSketch } from "./sketch.ts";

export const createDecor = (
  scene: Scene,
  materials: Materials,
  plan: CityPlan,
  view: Vec3,
  covers: readonly Vec3[],
) => {
  let built: Built | null = null;
  let theme: ThemeId | null = null;
  let visible = true;

  const clear = () => {
    if (built) {
      scene.remove(built.group);
      built.dispose();
      built = null;
    }
  };

  return {
    dispose: () => {
      clear();
      theme = null;
    },
    dressSteps: function* dressSteps(next: ThemeId, startAt: StartAt) {
      const sketch = createSketch(view, covers);
      yield* decorSteps(sketch, plan, next);
      clear();
      theme = next;

      if (sketch.faces.size > 0 || sketch.lines.size > 0) {
        built = raise(build(sketch, materials), startAt);
        built.group.visible = visible;
        scene.add(built.group);
      }
    },
    paint: (scheme: Scheme) => built?.paint(scheme, true),
    show: (shown: boolean) => {
      visible = shown;

      if (built) {
        built.group.visible = shown;
      }
    },
    get theme() {
      return theme;
    },
  };
};
