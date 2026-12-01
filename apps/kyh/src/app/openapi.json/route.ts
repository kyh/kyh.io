import { buildOpenApiDocument } from "#/lib/openapi.ts";

export const GET = () => Response.json(buildOpenApiDocument());
