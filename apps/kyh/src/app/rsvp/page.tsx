import { todaysPageMetadata } from "#/lib/todays-video.ts";
import { RSVPReader } from "./_components/rsvp-reader.tsx";

export const generateMetadata = async () =>
  await todaysPageMetadata({
    description: "Speed read through my bio",
    path: "/rsvp",
    title: "RSVP",
  });

const Page = () => <RSVPReader />;

export default Page;
