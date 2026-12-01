import { santaTrim } from "#/app/showcase/_components/city/blimp.ts";
import { santaHat } from "#/app/showcase/_components/city/hats.ts";
import { townTree } from "#/app/showcase/_components/city/decor-giants.ts";
import { christmasTree, present, snowman } from "#/app/showcase/_components/city/decor-props.ts";
import { GREEN, RED, snowfall } from "#/app/showcase/_components/city/palette.ts";
import { drawSleigh } from "#/app/showcase/_components/city/sky.ts";
import type { Town } from "#/app/showcase/_components/city/town-theme.ts";

export const town: Town = {
  blimp: {
    banner: "festiveRed",
    fins: "festiveGreen",
    lettering: "white",
    text: "HO HO HO",
    trim: santaTrim,
  },
  centerpiece: townTree,
  flyer: drawSleigh,
  hat: santaHat,
  lights: ["festiveRed", "gold", "festiveGreen", "accentBlue"],
  porch: (sketch, x, z, random) => {
    christmasTree(sketch, x, z, random, 0.42);
  },
  repaint: snowfall(),
  square: (sketch, x, z, random) => {
    christmasTree(sketch, x, z, random, 1.25);
    present(sketch, x + 0.2, z + 0.16, RED);
    present(sketch, x - 0.18, z + 0.2, GREEN, 0.8);
  },
  yard: (sketch, x, z) => {
    snowman(sketch, x, z);
  },
};
