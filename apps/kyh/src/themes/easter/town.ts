import { bunnyEarTrim } from "#/app/showcase/_components/city/blimp.ts";
import { bunnyEars } from "#/app/showcase/_components/city/hats.ts";
import { giantEgg } from "#/app/showcase/_components/city/decor-giants.ts";
import { egg } from "#/app/showcase/_components/city/decor-props.ts";
import { PASTEL_ROOFS, slopesOf } from "#/app/showcase/_components/city/palette.ts";
import type { Prop, Town } from "#/app/showcase/_components/city/town-theme.ts";

const pastelEgg: Prop = (sketch, x, z, random) => {
  egg(sketch, x, z, random.pick(PASTEL_ROOFS));
};

export const town: Town = {
  blimp: {
    banner: "accentPurple",
    fins: "accentPink",
    lettering: "white",
    text: "HAPPY EASTER",
    trim: bunnyEarTrim,
  },
  centerpiece: giantEgg,
  hat: bunnyEars,
  lights: ["accentPink", "accentYellow", "accentTeal", "accentPurple"],
  porch: pastelEgg,
  shore: pastelEgg,
  square: (sketch, x, z, random) => {
    egg(sketch, x, z, random.pick(PASTEL_ROOFS), 3.2);
    egg(sketch, x + 0.22, z + 0.1, random.pick(PASTEL_ROOFS));
    egg(sketch, x - 0.2, z + 0.14, random.pick(PASTEL_ROOFS));
  },
  vivid: new Set(slopesOf(PASTEL_ROOFS)),
  yard: (sketch, x, z, random) => {
    egg(sketch, x, z, random.pick(PASTEL_ROOFS));
    egg(sketch, x + 0.12, z + 0.06, random.pick(PASTEL_ROOFS));
    egg(sketch, x - 0.05, z + 0.13, random.pick(PASTEL_ROOFS));
  },
};
