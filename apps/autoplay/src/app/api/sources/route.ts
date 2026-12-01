import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import type { ChannelsPayload } from "#/lib/api-contract.ts";
import {
  addSourceRequestSchema,
  removeSourceRequestSchema,
  reorderSourcesRequestSchema,
} from "#/lib/api-contract.ts";
import { addRssSource, listChannels, removeSource, reorderSources } from "#/lib/lineup.ts";
import { errorResponse, readBody, requireSession } from "#/lib/route.ts";
import type { Session } from "#/lib/route.ts";

const lineupResponse = async (session: Session) => {
  const payload: ChannelsPayload = { channels: await listChannels(session) };

  return NextResponse.json(payload);
};

export const POST = async (request: NextRequest) => {
  const viewer = await requireSession("Sign in with X to add channels");

  if ("refused" in viewer) {
    return viewer.refused;
  }

  const body = await readBody(
    request,
    addSourceRequestSchema,
    "Expected { kind: 'rss', url: string }",
  );

  if ("refused" in body) {
    return body.refused;
  }

  try {
    await addRssSource(viewer.session, body.data.url);
  } catch (error) {
    return errorResponse(400, error instanceof Error ? error.message : "Couldn't read that feed");
  }

  return await lineupResponse(viewer.session);
};

export const DELETE = async (request: NextRequest) => {
  const viewer = await requireSession("Sign in with X to change channels");

  if ("refused" in viewer) {
    return viewer.refused;
  }

  const body = await readBody(request, removeSourceRequestSchema, "Expected { sourceId: string }");

  if ("refused" in body) {
    return body.refused;
  }

  await removeSource(viewer.session, body.data.sourceId);

  return await lineupResponse(viewer.session);
};

export const PATCH = async (request: NextRequest) => {
  const viewer = await requireSession("Sign in with X to change channels");

  if ("refused" in viewer) {
    return viewer.refused;
  }

  const body = await readBody(request, reorderSourcesRequestSchema, "Expected { order: string[] }");

  if ("refused" in body) {
    return body.refused;
  }

  await reorderSources(viewer.session, body.data.order);

  return await lineupResponse(viewer.session);
};
