import {
  TARGET_URL_HEADER,
  fromHeaders,
  handleRequest,
  resolveProxyConfig,
  responsePassthrough,
} from "@fal-ai/server-proxy";
import type { ProxyBehavior } from "@fal-ai/server-proxy";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";

import { DIRECTOR_MODEL } from "#/lib/api-contract.ts";
import { getSession } from "#/lib/auth.ts";
import { budgetViewerOf } from "#/lib/lineup.ts";
import { programming } from "#/lib/live.ts";
import type { BudgetViewer } from "#/lib/live.ts";
import { errorResponse } from "#/lib/route.ts";

const ICE_URL = "https://wma.fal.run/ice";
const SESSION_URL = "https://wma.fal.run/session";
const HEARTBEAT_URL = "https://wma.fal.run/session/heartbeat";

const sessionAnswerSchema = z.object({ session_id: z.string() });
const heartbeatSchema = z.object({ session_id: z.string() });

interface Admission {
  reservation?: string;
  viewer?: BudgetViewer;
}

const viewerOf = async () => {
  const session = await getSession();

  return session === null ? undefined : budgetViewerOf(session);
};

const config = resolveProxyConfig({
  allowUnauthorizedRequests: false,
  allowedEndpoints: [DIRECTOR_MODEL, `${DIRECTOR_MODEL}/**`],
});

const heartbeatOf = (body: string) => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }

  const beat = heartbeatSchema.safeParse(parsed);

  return beat.success ? beat.data.session_id : null;
};

const release = async (reservation: string) => {
  try {
    await programming.sessionRefused(reservation);
  } catch (error) {
    console.error("[proxy] release:", error);
  }
};

const settleSession = async (reservation: string, response: Response) => {
  if (!response.ok) {
    await release(reservation);

    return response;
  }

  try {
    const answer = sessionAnswerSchema.parse(await response.clone().json());
    await programming.sessionOpened(reservation, answer.session_id);

    return response;
  } catch (error) {
    console.error("[proxy] meter:", error);

    return errorResponse(503, "The session couldn't be metered — try again");
  }
};

export const POST = async (request: NextRequest) => {
  const target = request.headers.get(TARGET_URL_HEADER);
  const responseHeaders = new Headers();
  const body = await request.text();
  const beat = target === HEARTBEAT_URL ? heartbeatOf(body) : null;
  const admitted: Admission = {};

  const behavior: ProxyBehavior<Response> = {
    getHeader: (name) => request.headers.get(name),
    getHeaders: () => fromHeaders(request.headers),
    getRequestBody: async () => await Promise.resolve(body),
    id: "nextjs-app-router",
    method: request.method,
    respondWith: (status, data) => NextResponse.json(data, { headers: responseHeaders, status }),
    sendHeader: (name, value) => {
      responseHeaders.set(name, value);
    },
    sendResponse: responsePassthrough,
  };

  const isAuthenticated = async () => {
    const viewer = await viewerOf();

    if (viewer === undefined) {
      return false;
    }

    admitted.viewer = viewer;

    if (target === HEARTBEAT_URL) {
      return beat !== null && (await programming.mayContinue(beat, viewer));
    }

    if (target === SESSION_URL) {
      admitted.reservation = await programming.reserveSession(viewer);

      return admitted.reservation !== undefined;
    }

    // WARNING: refuse every other spelling: fal's proxy also takes `/session/` and `/%73ession` for a session, which would open one unmetered.
    return target === ICE_URL && (await programming.mayOpen(viewer));
  };

  let response: Response;

  try {
    response = await handleRequest(behavior, { ...config, isAuthenticated });
  } catch (error) {
    if (admitted.reservation !== undefined) {
      await release(admitted.reservation);
    }

    throw error;
  }

  if (admitted.reservation !== undefined) {
    return await settleSession(admitted.reservation, response);
  }

  if (beat !== null && admitted.viewer !== undefined && response.ok) {
    try {
      await programming.sessionSeen(beat, admitted.viewer);
    } catch (error) {
      console.error("[proxy] meter:", error);
    }
  }

  return response;
};
