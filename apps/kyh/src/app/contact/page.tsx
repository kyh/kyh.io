import { ProsePage } from "#/components/prose-page.tsx";
import { contactContent } from "#/lib/page-content.ts";
import { todaysPageMetadata } from "#/lib/todays-video.ts";

export const generateMetadata = async () => await todaysPageMetadata(contactContent);

const Page = () => <ProsePage content={contactContent} />;

export default Page;
