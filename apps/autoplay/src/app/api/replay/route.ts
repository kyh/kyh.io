import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import type { ReplayPayload } from "#/lib/api-contract.ts";
import { getSession } from "#/lib/auth.ts";
import { resolveSource } from "#/lib/lineup.ts";
import { listSessions } from "#/lib/recordings.ts";
import { errorResponse } from "#/lib/route.ts";

export const GET = async (request: NextRequest) => {
  const sourceId = request.nextUrl.searchParams.get("sourceId");

  if (sourceId === null) {
    return errorResponse(400, "Expected ?sourceId=");
  }

  const source = await resolveSource(sourceId, await getSession());

  if (source === null) {
    return errorResponse(404, "No such channel");
  }

  const payload: ReplayPayload = { sessions: await listSessions(source.channelKey) };

  return NextResponse.json(payload);
};
