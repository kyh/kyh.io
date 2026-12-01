import { ProsePage } from "#/components/prose-page.tsx";
import { agentsContent } from "#/lib/page-content.ts";
import { todaysPageMetadata } from "#/lib/todays-video.ts";

export const generateMetadata = async () => await todaysPageMetadata(agentsContent);

const Page = () => <ProsePage content={agentsContent} />;

export default Page;
