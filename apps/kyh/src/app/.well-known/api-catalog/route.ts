import { buildApiCatalog } from "#/lib/openapi.ts";

export const GET = () =>
  Response.json(buildApiCatalog(), {
    headers: {
      "Content-Type": 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
    },
  });
