import { availableLessons, defaultLesson, lessonPath } from "./curriculum.ts";
import type { AvailableLesson } from "./curriculum.ts";

export type Screen =
  | { kind: "lesson"; lesson: AvailableLesson; canonicalPath: string }
  | { kind: "not-found" };

export interface RouteEntry {
  path: string;
  screen: Screen;
}

export const routeTable: RouteEntry[] = [
  { path: "/", screen: { kind: "lesson", lesson: defaultLesson, canonicalPath: "/" } },
  ...availableLessons.map(
    (lesson) =>
      ({
        path: lessonPath(lesson.slug),
        screen: { kind: "lesson", lesson, canonicalPath: lessonPath(lesson.slug) },
      }) satisfies RouteEntry,
  ),
  { path: "*", screen: { kind: "not-found" } },
];
