import type { CityProject } from "./_components/city/draw-landmarks.ts";
import { projects } from "#/lib/data.ts";
import { todaysPageMetadata } from "#/lib/todays-video.ts";
import { CityShowcase } from "./_components/city-showcase.tsx";

export const generateMetadata = async () =>
  await todaysPageMetadata({
    description: "Always on a side quest",
    path: "/showcase",
    title: "Showcase",
  });

const cityProjects: CityProject[] = projects.map((project) => ({
  colors: project.colors,
  description: project.description,
  favicon: project.favicon,
  kind: project.type,
  slug: project.slug,
  title: project.title,
  url: project.url,
}));

const Page = () => (
  <main>
    <h1 className="sr-only">Showcase: a city of everything I&apos;ve built</h1>
    <CityShowcase projects={cityProjects} />
  </main>
);

export default Page;
