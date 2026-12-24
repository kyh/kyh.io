import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { countsWithVote, shownCounts } from "./vote-counts.ts";

const served = { justified: 2, unjustified: 5 };

describe("the counts on screen", () => {
  it("move with the visitor's vote until the server's counts move", () => {
    const voted = countsWithVote(served, undefined, undefined, "unjustified");
    assert.deepEqual(shownCounts(served, voted), { justified: 2, unjustified: 6 });
    assert.deepEqual(shownCounts({ justified: 2, unjustified: 6 }, voted), {
      justified: 2,
      unjustified: 6,
    });
  });

  it("follow a switch and a vote taken back", () => {
    const voted = countsWithVote(served, undefined, undefined, "unjustified");
    const switched = countsWithVote(served, voted, "unjustified", "justified");
    assert.deepEqual(shownCounts(served, switched), { justified: 3, unjustified: 5 });
    const removed = countsWithVote(served, switched, "justified", "justified");
    assert.deepEqual(shownCounts(served, removed), served);
  });

  it("take a vote back from counts that already include it", () => {
    const voted = countsWithVote(served, undefined, undefined, "unjustified");
    const refreshed = { justified: 2, unjustified: 6 };
    const removed = countsWithVote(refreshed, voted, "unjustified", "unjustified");
    assert.deepEqual(shownCounts(refreshed, removed), served);
  });
});
