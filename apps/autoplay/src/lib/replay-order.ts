/** The next chunk to play once chunk `played` has been: the lowest listed after it. */
export const chunkAfter = <Chunk extends { index: number }>(chunks: Chunk[], played: number) =>
  chunks.find((chunk) => chunk.index > played);

export interface BufferedRange {
  start: number;
  end: number;
}

// WARNING: Chromium stops for want of data up to two seconds short of where the buffered range ends, not at its end.
const AT_THE_EDGE_SECONDS = 3;

/** Where playback stopped at `at` picks up again: past the gap a lost chunk left, if that is what stopped it. */
export const resumeAt = (ranges: BufferedRange[], at: number) =>
  ranges.some((range) => range.start <= at && range.end - at > AT_THE_EDGE_SECONDS)
    ? undefined
    : ranges.find((range) => range.start > at)?.start;
