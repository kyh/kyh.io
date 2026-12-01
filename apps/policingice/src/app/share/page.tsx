import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { DatabaseNotConfigured } from "#/components/database-not-configured.tsx";
import { incidents, videos } from "#/db/drizzle-schema.ts";
import { databaseConfigured } from "#/lib/env.ts";
import { detectPlatform, isValidVideoUrl, resolveVideoUrl } from "#/lib/video-utils.ts";

const MAX_INPUT_LENGTH = 2048;

const sanitizeInput = (input?: string) =>
  input === undefined || input === "" ? undefined : input.slice(0, MAX_INPUT_LENGTH);

const extractUrls = (text: string) => {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`[\]]+/giu;
  const matches = text.match(urlRegex) ?? [];

  return matches.map((url) => url.replace(/[.,;:!?)]+$/u, ""));
};

const findVideoUrl = (url?: string, text?: string, title?: string) => {
  if (url !== undefined && url !== "" && isValidVideoUrl(url)) {
    return url;
  }

  if (text !== undefined && text !== "") {
    const found = extractUrls(text).find(isValidVideoUrl);

    if (found !== undefined && found !== "") {
      return found;
    }
  }

  if (title !== undefined && title !== "") {
    const found = extractUrls(title).find(isValidVideoUrl);

    if (found !== undefined && found !== "") {
      return found;
    }
  }

  return null;
};

const loadDatabase = async () => await import("#/db/drizzle-client.ts");

const ShareHandler = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) => {
  if (!databaseConfigured) {
    return <DatabaseNotConfigured />;
  }

  const { db } = await loadDatabase();
  const params = await searchParams;
  const url = sanitizeInput(params.url);
  const text = sanitizeInput(params.text);
  const title = sanitizeInput(params.title);

  let videoUrl = findVideoUrl(url, text, title);

  if (videoUrl === null || videoUrl === "") {
    redirect("/?error=invalid_url");
  }

  videoUrl = await resolveVideoUrl(videoUrl);

  const existingVideo = await db.query.videos.findFirst({
    where: { url: videoUrl },
  });

  if (existingVideo) {
    redirect(`/incident/${existingVideo.incidentId}`);
  }

  const platform = detectPlatform(videoUrl);

  const incident = await db.transaction(async (tx) => {
    const [newIncident] = await tx
      .insert(incidents)
      .values({
        incidentDate: new Date(),
        status: "approved",
      })
      .returning();

    await tx.insert(videos).values({
      incidentId: newIncident.id,
      platform,
      url: videoUrl,
    });

    return newIncident;
  });

  return redirect(`/incident/${incident.id}`);
};

export const metadata: Metadata = { robots: { follow: false, index: false } };

const SharePage = ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) => (
  <Suspense
    fallback={
      <div className="flex min-h-screen items-center justify-center">
        <span className="text-sm text-muted-foreground">Redirecting...</span>
      </div>
    }
  >
    <ShareHandler searchParams={searchParams} />
  </Suspense>
);

export default SharePage;
