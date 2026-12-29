"use client";

import { useState } from "react";

import type { z } from "zod";

import type {
  ChannelSummary,
  SessionPayload,
  removeSourceRequestSchema,
  reorderSourcesRequestSchema,
} from "#/lib/api-contract.ts";
import {
  addSourceRequestSchema,
  channelsPayloadSchema,
  jsonRequest,
  requestJson,
} from "#/lib/api-contract.ts";
import { authClient } from "#/lib/auth-client.ts";
import { GOOGLE_SOURCES, SOURCE_KIND_NAMES } from "#/lib/source-kinds.ts";
import type { SourceKind } from "#/lib/source-kinds.ts";
import { Glyph } from "#/components/glyph.tsx";
import { WindowDialog } from "#/components/window-dialog.tsx";

interface SourcesDialogProps {
  channels: ChannelSummary[];
  google: SessionPayload["google"];
  onLineup: (channels: ChannelSummary[]) => void;
  onClose: () => void;
}

type LineupEdit =
  | { method: "POST"; body: z.infer<typeof addSourceRequestSchema> }
  | { method: "DELETE"; body: z.infer<typeof removeSourceRequestSchema> }
  | { method: "PATCH"; body: z.infer<typeof reorderSourcesRequestSchema> };

const connectGoogle = (scope: string) => {
  void authClient.linkSocial({ callbackURL: "/", provider: "google", scopes: [scope] });
};

const editLineup = async (edit: LineupEdit) =>
  await requestJson(
    "/api/sources",
    channelsPayloadSchema,
    "Couldn't change the lineup",
    jsonRequest(edit.method, edit.body),
  );

export const SourcesDialog = (props: SourcesDialogProps) => {
  const [feedUrl, setFeedUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const own = props.channels.filter((channel) => channel.number > 1);
  const has = (kind: SourceKind) => own.some((channel) => channel.kind === kind);

  const apply = async (edit: LineupEdit) => {
    setBusy(true);
    setError(undefined);
    let applied = false;

    try {
      const result = await editLineup(edit);

      if ("error" in result) {
        setError(result.error);
      } else {
        props.onLineup(result.data.channels);
        applied = true;
      }
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Couldn't update the lineup");
    }

    setBusy(false);

    return applied;
  };

  const addFeed = async () => {
    const url = feedUrl.trim();

    if (url === "") {
      return;
    }

    const body = addSourceRequestSchema.safeParse({ kind: "rss", url });

    if (!body.success) {
      setError("That doesn't look like a URL");

      return;
    }

    if (await apply({ body: body.data, method: "POST" })) {
      setFeedUrl("");
    }
  };

  const move = (index: number, delta: number) => {
    const order = own.map((channel) => channel.sourceId);
    const target = index + delta;
    const moving = order[index];
    const displaced = order[target];

    if (moving === undefined || displaced === undefined) {
      return;
    }

    order[index] = displaced;
    order[target] = moving;
    void apply({ body: { order }, method: "PATCH" });
  };

  return (
    <WindowDialog open onClose={props.onClose} title="Sources" tone="cyan">
      <div className="bevel-in m-3 min-h-0 flex-1 space-y-3 overflow-y-auto bg-white/70 p-2 text-2xs">
        <ul className="space-y-1">
          {props.channels.map((channel, index) => (
            <li
              key={channel.sourceId}
              className="flex items-center gap-2 border-2 border-outline bg-chrome px-2 py-1"
            >
              <span className="w-12 shrink-0 tracking-widest uppercase">
                CH {String(channel.number).padStart(2, "0")}
              </span>
              <span className="w-20 shrink-0 text-3xs tracking-widest uppercase opacity-60">
                {SOURCE_KIND_NAMES[channel.kind]}
              </span>
              <span className="min-w-0 flex-1 truncate">{channel.label}</span>
              {channel.number > 1 && (
                <>
                  <button
                    type="button"
                    disabled={busy || index <= 1}
                    onClick={() => {
                      move(index - 1, -1);
                    }}
                    aria-label="Move up"
                    className="y2k-btn status-btn cursor-pointer disabled:cursor-default"
                  >
                    <Glyph name="up" size={8} />
                  </button>
                  <button
                    type="button"
                    disabled={busy || index >= props.channels.length - 1}
                    onClick={() => {
                      move(index - 1, 1);
                    }}
                    aria-label="Move down"
                    className="y2k-btn status-btn cursor-pointer disabled:cursor-default"
                  >
                    <Glyph name="down" size={8} />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      void apply({ body: { sourceId: channel.sourceId }, method: "DELETE" });
                    }}
                    className="y2k-btn status-btn cursor-pointer disabled:cursor-default"
                  >
                    remove
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>

        <div className="space-y-2 border-t-2 border-outline pt-2">
          <p className="text-3xs tracking-[0.3em] uppercase opacity-60">Connect</p>
          {props.google === "ready" && (
            <div className="flex flex-wrap gap-1">
              {GOOGLE_SOURCES.map((entry) => (
                <button
                  key={entry.kind}
                  type="button"
                  disabled={has(entry.kind)}
                  onClick={() => {
                    connectGoogle(entry.scope);
                  }}
                  className="y2k-btn cursor-pointer px-3 py-1 text-3xs tracking-widest uppercase disabled:cursor-default"
                >
                  {has(entry.kind)
                    ? `${entry.label} ✓`
                    : `${SOURCE_KIND_NAMES[entry.kind]} ${entry.label}`}
                </button>
              ))}
            </div>
          )}
          {props.google === "owner-only" && (
            <p className="text-3xs opacity-60">
              Gmail and YouTube open to everyone once Google has verified the app.
            </p>
          )}
          {props.google === "unconfigured" && (
            <p className="text-3xs opacity-60">
              Google isn&apos;t configured on this station — GOOGLE_CLIENT_ID /
              GOOGLE_CLIENT_SECRET.
            </p>
          )}
          <form
            className="flex gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              void addFeed();
            }}
          >
            <input
              type="url"
              required
              value={feedUrl}
              onChange={(event) => {
                setFeedUrl(event.target.value);
              }}
              placeholder="https://example.com/feed.xml"
              aria-label="Feed URL"
              className="bevel-in min-w-0 flex-1 bg-white px-2 py-1 text-2xs focus-visible:outline-2 focus-visible:outline-accent"
            />
            <button
              type="submit"
              disabled={busy}
              className="y2k-btn cursor-pointer px-3 py-1 text-3xs tracking-widest uppercase disabled:cursor-default"
            >
              add feed
            </button>
          </form>
          {error !== undefined && <p className="text-3xs text-red-700 select-text">{error}</p>}
        </div>
      </div>
    </WindowDialog>
  );
};
