import { and, eq, gt, ne, or, sql } from "drizzle-orm";

import { db } from "#/db/drizzle-client.ts";
import { incidents, votes } from "#/db/drizzle-schema.ts";
import type { VoteType } from "#/db/drizzle-schema.ts";

/**
 * A visitor's vote on an incident: added, switched to `type`, or taken back when it was `type`
 * already. One batch is one transaction, so overlapping requests count as if they had queued. The
 * counts move by what the visitor's vote changes, never to a tally of the rows: seeded counts have
 * no votes behind them.
 */
export const castVote = async ({
  incidentId,
  sessionId,
  type,
}: {
  incidentId: number;
  sessionId: string;
  type: VoteType;
}) => {
  const mine = and(eq(votes.incidentId, incidentId), eq(votes.sessionId, sessionId));
  const same = db.$count(votes, and(mine, eq(votes.type, type)));
  const other = db.$count(votes, and(mine, ne(votes.type, type)));

  const [field, otherField] =
    type === "unjustified"
      ? (["unjustifiedCount", "justifiedCount"] as const)
      : (["justifiedCount", "unjustifiedCount"] as const);

  const { 2: replaced } = await db.batch([
    db
      .update(incidents)
      .set({
        [field]: sql`${incidents[field]} + iif(${same} > 0, -${same}, 1)`,
        [otherField]: sql`${incidents[otherField]} - ${other}`,
      })
      .where(eq(incidents.id, incidentId)),
    db.insert(votes).values({ incidentId, sessionId, type }),
    db
      .delete(votes)
      .where(and(mine, or(ne(votes.type, type), gt(same, 1))))
      .returning({ type: votes.type }),
  ]);

  if (replaced.length === 0) {
    return "added";
  }

  return replaced.some((vote) => vote.type === type) ? "removed" : "switched";
};
