import type { ComponentType } from "react";

import type { AvailableLessonSlug } from "./curriculum.ts";
import { PredictionLesson } from "./lessons/prediction/lesson.tsx";

export const lessonPages = {
  prediction: PredictionLesson,
} satisfies Record<AvailableLessonSlug, ComponentType>;
