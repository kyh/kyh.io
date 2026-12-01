import { useEffect, useRef } from "react";
import { Link, Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { PageMetadata } from "./components/page-metadata.tsx";
import type { AvailableLesson } from "./curriculum.ts";
import { lessonPages } from "./lesson-registry.ts";
import { routeTable } from "./route-table.ts";
import type { Screen } from "./route-table.ts";

const LessonRoute = ({
  lesson,
  canonicalPath,
}: {
  lesson: AvailableLesson;
  canonicalPath: string;
}) => {
  const Lesson = lessonPages[lesson.slug];

  return (
    <>
      <PageMetadata
        title={lesson.page.title}
        description={lesson.page.description}
        path={canonicalPath}
      />
      <Lesson />
    </>
  );
};

const NotFoundPage = () => {
  const location = useLocation();

  return (
    <>
      <PageMetadata
        title="Page not found | Visual ML"
        description="The requested Visual ML lesson could not be found."
        path={location.pathname}
      />
      <main className="not-found" tabIndex={-1}>
        <h1>Page not found</h1>
        <Link to="/">Return to Visual ML</Link>
      </main>
    </>
  );
};

const RouteLayout = () => {
  const location = useLocation();
  const previousPath = useRef(location.pathname);

  useEffect(() => {
    const pathChanged = previousPath.current !== location.pathname;
    previousPath.current = location.pathname;

    let cleanup: (() => void) | undefined;

    if (pathChanged) {
      const frame = requestAnimationFrame(() => {
        document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
      });

      cleanup = () => {
        cancelAnimationFrame(frame);
      };
    }

    return cleanup;
  }, [location.pathname]);

  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
};

const screenElement = (screen: Screen) =>
  screen.kind === "lesson" ? (
    <LessonRoute lesson={screen.lesson} canonicalPath={screen.canonicalPath} />
  ) : (
    <NotFoundPage />
  );

export const routes: RouteObject[] = [
  {
    element: <RouteLayout />,
    children: routeTable.map(({ path, screen }) => ({ path, element: screenElement(screen) })),
  },
];
