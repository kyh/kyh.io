import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { db } from "#/db/drizzle-client.ts";

import {
  incidentDescription,
  incidentJsonLd,
  incidentPath,
  incidentTitle,
  serializeJsonLd,
} from "#/lib/incident-seo.ts";
import { onPublicSite } from "#/lib/moderation.ts";
import { siteName } from "#/lib/site.ts";

import { getIncident, parseId } from "./get-incident.ts";
import { IncidentDetail } from "./incident-detail.tsx";

export const ensureStatic = "navigation";

/** Never empty: Cache Components fails the build on `[]` (a fresh local database), so "0", which `parseId` rejects, stands in and renders `notFound()`. */
export const generateStaticParams = async () => {
  const rows = await db.query.incidents.findMany({
    columns: { id: true },
    limit: 100,
    orderBy: { createdAt: "desc" },
    where: onPublicSite,
  });

  return rows.length === 0 ? [{ id: "0" }] : rows.map((row) => ({ id: String(row.id) }));
};

export const generateMetadata = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const incidentId = parseId(id);
  const incident = incidentId === null ? null : await getIncident(incidentId);

  if (!incident) {
    return { robots: { index: false } } satisfies Metadata;
  }

  const title = incidentTitle(incident);
  const description = incidentDescription(incident);
  const path = incidentPath(incident.id);

  return {
    alternates: { canonical: path },
    description,
    openGraph: {
      description,
      publishedTime: incident.createdAt?.toISOString(),
      siteName,
      title,
      type: "article",
      url: path,
    },
    title,
    twitter: { card: "summary_large_image", description, title },
  } satisfies Metadata;
};

const IncidentPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const incidentId = parseId(id);

  if (incidentId === null) {
    notFound();
  }

  const incident = await getIncident(incidentId);

  if (!incident) {
    notFound();
  }

  return (
    <>
      <script type="application/ld+json">{serializeJsonLd(incidentJsonLd(incident))}</script>
      <IncidentDetail incident={incident} />
    </>
  );
};

export default IncidentPage;
