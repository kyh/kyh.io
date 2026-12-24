import { anonymousClient, inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { Auth } from "#/lib/auth.ts";

export const authClient = createAuthClient({
  plugins: [anonymousClient(), inferAdditionalFields<Auth>()],
});
