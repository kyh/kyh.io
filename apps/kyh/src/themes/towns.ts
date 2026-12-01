import type { Town } from "#/app/showcase/_components/city/town-theme.ts";
import type { ThemeId } from "./index.ts";
import { town as christmas } from "./christmas/town.ts";
import { town as classic } from "./classic/town.ts";
import { town as easter } from "./easter/town.ts";
import { town as halloween } from "./halloween/town.ts";
import { town as lunarNewYear } from "./lunar-new-year/town.ts";
import { town as stPatricks } from "./st-patricks/town.ts";
import { town as thanksgiving } from "./thanksgiving/town.ts";
import { town as valentines } from "./valentines/town.ts";

export const TOWNS: Record<ThemeId, Town> = {
  christmas,
  classic,
  easter,
  halloween,
  lunarNewYear,
  stPatricks,
  thanksgiving,
  valentines,
};
