import { NextResponse, connection } from "next/server";

import type { SessionPayload } from "#/lib/api-contract.ts";
import { auth, getSession } from "#/lib/auth.ts";
import {
  env,
  googleConfigured,
  googleOpenToAll,
  missingEnvKeys,
  recordingConfigured,
} from "#/lib/env.ts";
import { ensureSources, isOwnerHandle, listChannels } from "#/lib/lineup.ts";

const googleFor = (owner: boolean) => {
  if (!googleConfigured) {
    return "unconfigured" satisfies SessionPayload["google"];
  }

  return (googleOpenToAll || owner ? "ready" : "owner-only") satisfies SessionPayload["google"];
};

export const GET = async () => {
  await connection();
  const session = await getSession();

  if (session !== null) {
    await ensureSources(session);
  }

  const owner = session !== null && isOwnerHandle(session.user.username);

  const payload: SessionPayload = {
    channels: await listChannels(session),
    google: googleFor(owner),
    liveReady: env.FAL_KEY !== undefined,
    loginReady: auth !== undefined,
    missingKeys: missingEnvKeys(),
    recordReady: recordingConfigured,
    user:
      session === null
        ? null
        : {
            name: session.user.name,
            profileImageUrl: session.user.image ?? undefined,
            username: session.user.username ?? session.user.name,
          },
  };

  return NextResponse.json(payload);
};
