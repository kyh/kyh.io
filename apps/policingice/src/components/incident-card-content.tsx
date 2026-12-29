"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Pin } from "lucide-react";

import type { VideoPlatform } from "#/db/drizzle-schema.ts";
import { formatDate } from "#/lib/format.ts";
import { VideoCarousel } from "./video-carousel.tsx";
import { cn } from "cn";

interface Video {
  id: number;
  url: string;
  platform: VideoPlatform;
}

interface IncidentCardContentProps {
  incidentId: number;
  location: string | null;
  incidentDate: Date | null;
  createdAt: Date | null;
  videos: Video[];
  unjustifiedCount: number;
  justifiedCount: number;
  userVote: "unjustified" | "justified" | null;
  onVote: (type: "unjustified" | "justified") => void;
  onReport?: () => void;
  reported?: boolean;
  pinned?: boolean;
  headerRight?: React.ReactNode;
}

export const IncidentCardContent = ({
  incidentId,
  location,
  incidentDate,
  createdAt,
  videos,
  unjustifiedCount,
  justifiedCount,
  userVote,
  onVote,
  onReport,
  reported,
  pinned,
  headerRight,
}: IncidentCardContentProps) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const displayDate = incidentDate ?? createdAt;
  const currentVideo = videos[currentSlide] ?? videos[0];

  return (
    <>
      <VideoCarousel
        videos={videos}
        incidentId={incidentId}
        onSlideChange={setCurrentSlide}
        header={
          <Link href={`/incident/${incidentId}`}>
            {location}
            {location !== null && location !== "" && displayDate && <> · </>}
            {displayDate && formatDate(displayDate)}
          </Link>
        }
        headerRight={
          <>
            {pinned === true && (
              <Pin className="size-4 fill-yellow-500 text-yellow-500" aria-label="Pinned" />
            )}
            {headerRight}
          </>
        }
      />

      <div className="mt-3 flex items-center justify-between text-sm">
        <fieldset className="flex items-center gap-4" aria-label="Vote on this incident">
          <button
            type="button"
            onClick={() => {
              onVote("unjustified");
            }}
            className={cn(
              "cursor-pointer",
              userVote === "unjustified"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={userVote === "unjustified"}
            aria-label={`Vote unjustified, ${unjustifiedCount} votes`}
          >
            unjustified ({unjustifiedCount})
          </button>
          <button
            type="button"
            onClick={() => {
              onVote("justified");
            }}
            className={cn(
              "cursor-pointer",
              userVote === "justified"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={userVote === "justified"}
            aria-label={`Vote justified, ${justifiedCount} votes`}
          >
            justified ({justifiedCount})
          </button>
        </fieldset>
        <div className="flex items-center gap-3">
          <a
            href={currentVideo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
            aria-label={`Open video on ${currentVideo.platform === "twitter" ? "X" : currentVideo.platform} (opens in new tab)`}
          >
            open on {currentVideo.platform === "twitter" ? "x" : currentVideo.platform}
            <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
          </a>
          {onReport && (
            <button
              type="button"
              onClick={onReport}
              disabled={reported}
              className={cn(
                "cursor-pointer",
                reported === true
                  ? "text-muted-foreground/40"
                  : "text-muted-foreground hover:text-destructive",
              )}
              aria-label={
                reported === true ? "This incident has been reported" : "Report this incident"
              }
            >
              {reported === true ? "reported" : "report"}
            </button>
          )}
        </div>
      </div>
    </>
  );
};
