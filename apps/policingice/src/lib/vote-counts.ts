import type { VoteType } from "#/db/drizzle-schema.ts";

export type VoteCounts = Record<VoteType, number>;

/** What a visitor's votes made of the counts the server had sent when they were cast. */
export interface LocalCounts {
  served: VoteCounts;
  shown: VoteCounts;
}

/** The counts to show: the visitor's own until the server sends different ones, which then hold their vote. */
export const shownCounts = (served: VoteCounts, local: LocalCounts | undefined) =>
  local !== undefined &&
  local.served.justified === served.justified &&
  local.served.unjustified === served.unjustified
    ? local.shown
    : served;

/** The counts once a visitor who had voted `previous` votes `type`; the same vote again takes it back. */
export const countsWithVote = (
  served: VoteCounts,
  local: LocalCounts | undefined,
  previous: VoteType | undefined,
  type: VoteType,
) => {
  const shown = { ...shownCounts(served, local) };

  if (previous !== undefined) {
    shown[previous] -= 1;
  }

  if (previous !== type) {
    shown[type] += 1;
  }

  return { served, shown } satisfies LocalCounts;
};
