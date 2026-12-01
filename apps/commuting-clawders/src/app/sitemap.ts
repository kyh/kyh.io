import type { MetadataRoute } from "next";

import { SITE_URL } from "#/lib/site.ts";

export default function sitemap() {
  return [{ changeFrequency: "daily", priority: 1, url: SITE_URL }] satisfies MetadataRoute.Sitemap;
}
