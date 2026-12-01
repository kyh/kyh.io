import { ProsePage } from "#/components/prose-page.tsx";
import { privacyContent } from "#/lib/page-content.ts";
import { todaysPageMetadata } from "#/lib/todays-video.ts";

export const generateMetadata = async () => await todaysPageMetadata(privacyContent);

const Page = () => <ProsePage content={privacyContent} />;

export default Page;
