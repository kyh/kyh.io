import { eq, sql } from "drizzle-orm";

import { db } from "#/db/drizzle-client.ts";
import { incidents } from "#/db/drizzle-schema.ts";

/** What the public sees. Only an admin takes an incident out of it, by hiding or deleting it. */
export const onPublicSite = { deletedAt: { isNull: true }, status: "approved" } as const;

/**
 * Counts a visitor's report for the admin to review. Reports are anonymous and unlimited, so they
 * never decide what the public sees.
 */
export const addReport = async (incidentId: number) => {
  await db
    .update(incidents)
    .set({ reportCount: sql`${incidents.reportCount} + 1` })
    .where(eq(incidents.id, incidentId));
};

/** Every incident for the admin's list: public ones with reports first, most reported on top. */
export const listForReview = async () =>
  await db.query.incidents.findMany({
    orderBy: (incident, { desc }) => [
      desc(sql`iif(${incident.status} = 'approved', ${incident.reportCount}, 0)`),
      desc(incident.createdAt),
    ],
    where: { deletedAt: { isNull: true } },
    with: { videos: true },
  });
