import type { Picture } from "#/app/showcase/_components/city/picture.ts";
import { pictureOf } from "#/app/showcase/_components/city/picture.ts";
import type { ThemeId } from "./index.ts";
import { THEMES } from "./index.ts";
import { TOWNS } from "./towns.ts";

export type HatPictures = Partial<Record<ThemeId, Picture>>;

export const HAT_PICTURES: HatPictures = Object.fromEntries(
  THEMES.flatMap(({ id, mode }) => {
    const { hat } = TOWNS[id];

    return hat ? [[id, pictureOf(hat, mode === "dark" ? "night" : "day")]] : [];
  }),
);
