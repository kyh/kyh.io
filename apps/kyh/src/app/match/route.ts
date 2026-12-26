import { buildMatchHtml } from "#/lib/match-html.ts";

export const GET = () =>
  new Response(buildMatchHtml(), {
    headers: {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex",
    },
  });
