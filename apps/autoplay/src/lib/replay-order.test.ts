import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { chunkAfter, resumeAt } from "./replay-order.ts";

const listed = (...indexes: number[]) => indexes.map((index) => ({ index }));

describe("chunkAfter", () => {
  it("follows the recording's own numbering, over a chunk that was lost", () => {
    assert.deepEqual(chunkAfter(listed(0, 1, 2), 1), { index: 2 });
    assert.deepEqual(chunkAfter(listed(0, 2, 3), 0), { index: 2 });
    assert.equal(chunkAfter(listed(0, 1), 1), undefined);
  });

  it("never plays a chunk twice when an earlier one turns up after it", () => {
    assert.equal(chunkAfter(listed(0, 1, 2), 2), undefined);
    assert.deepEqual(chunkAfter(listed(0, 1, 2, 3), 2), { index: 3 });
  });
});

describe("resumeAt", () => {
  const gapped = [
    { end: 20.1, start: 0 },
    { end: 60, start: 30.2 },
  ];

  it("is the far side of the gap playback has stopped at", () => {
    assert.equal(resumeAt(gapped, 20.1), 30.2);
    assert.equal(resumeAt(gapped, 18.2), 30.2);
    assert.equal(resumeAt(gapped, 25), 30.2);
  });

  it("is nowhere while there is more to play here, or nothing further on", () => {
    assert.equal(resumeAt(gapped, 12), undefined);
    assert.equal(resumeAt(gapped, 60), undefined);
    assert.equal(resumeAt([], 0), undefined);
  });
});
