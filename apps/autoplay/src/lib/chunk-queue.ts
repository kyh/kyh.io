export interface ChunkQueueLimits {
  /** How long a chunk may take to upload, tries and pauses together, before it is given up. */
  uploadMs: number;
  /** The same for registering one that uploaded. */
  registerMs: number;
  pauseMs: number;
}

const pause = async (ms: number) => {
  // oxlint-disable-next-line promise/avoid-new -- a browser timer has no promise of its own
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const keepTrying = async <T>(
  step: (signal: AbortSignal) => Promise<T>,
  forMs: number,
  pauseMs: number,
) => {
  const signal = AbortSignal.timeout(forMs);

  const attempt: () => Promise<{ value: T } | null> = async () => {
    if (signal.aborted) {
      return null;
    }

    try {
      return { value: await step(signal) };
    } catch {
      await pause(pauseMs);

      return await attempt();
    }
  };

  return await attempt();
};

/**
 * Publishes a recording's chunks: they upload side by side, but each registers only once every chunk
 * cut before it has registered or been given up. So a chunk missing before a listed one is lost, not
 * late, and a replay may pass over it at once. A step has to stop when its signal aborts.
 */
export const createChunkQueue = ({ pauseMs, registerMs, uploadMs }: ChunkQueueLimits) => {
  let turn: Promise<void> = Promise.resolve();

  return {
    add: <Stored>(
      upload: (signal: AbortSignal) => Promise<Stored>,
      register: (stored: Stored, signal: AbortSignal) => Promise<void>,
    ) => {
      const uploading = keepTrying(upload, uploadMs, pauseMs);
      const before = turn;

      turn = (async () => {
        await before;
        const stored = await uploading;

        if (stored !== null) {
          await keepTrying(
            async (signal) => {
              await register(stored.value, signal);
            },
            registerMs,
            pauseMs,
          );
        }
      })();
    },
    settled: async () => {
      await turn;
    },
  };
};
