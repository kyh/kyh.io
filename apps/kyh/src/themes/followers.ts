import type { ComponentType, LazyExoticComponent } from "react";
import { lazy } from "react";

import type { ThemeId } from "./index.ts";

type Follower = LazyExoticComponent<ComponentType>;

const follower = (load: () => Promise<{ Follower: ComponentType }>) =>
  lazy(async () => {
    const { Follower: loaded } = await load();

    return { default: loaded };
  });

export const FOLLOWERS: Record<ThemeId, Follower | null> = {
  christmas: follower(async () => await import("./christmas/follower.tsx")),
  classic: null,
  easter: follower(async () => await import("./easter/follower.tsx")),
  halloween: follower(async () => await import("./halloween/follower.tsx")),
  lunarNewYear: follower(async () => await import("./lunar-new-year/follower.tsx")),
  stPatricks: follower(async () => await import("./st-patricks/follower.tsx")),
  thanksgiving: follower(async () => await import("./thanksgiving/follower.tsx")),
  valentines: follower(async () => await import("./valentines/follower.tsx")),
};
