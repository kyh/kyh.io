import { ProsePage } from "#/components/prose-page.tsx";
import { aboutContent } from "#/lib/page-content.ts";
import { todaysPageMetadata } from "#/lib/todays-video.ts";

export const generateMetadata = async () => await todaysPageMetadata(aboutContent);

const Page = () => <ProsePage content={aboutContent} />;

export default Page;
