export interface ChunkQueueLimits {
  /** How long the first chunk may take for each step: it holds the stream's header, so nothing plays without it. */
  firstMs: number;
  /** How long any other chunk may take to upload, tries and pauses together, before it is given up. */
  uploadMs: number;
  /** The same for registering one that uploaded, and how long the first waits for one answer before it asks again. */
  registerMs: number;
  pauseMs: number;
}

const pause = async (ms: number) => {
  // oxlint-disable-next-line promise/avoid-new -- a browser timer has no promise of its own
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

// WARNING: abort with a plain `abort()`, not the timeout's own reason: Vercel Blob tries a request that ended in anything but an AbortError ten times more.
const expiry = async (controller: AbortController, ms: number) => {
  const timeout = AbortSignal.timeout(ms);

  // oxlint-disable-next-line promise/avoid-new -- an abort event has no promise of its own
  await new Promise((resolve) => {
    timeout.addEventListener("abort", resolve, { once: true });
  });
  controller.abort();

  return null;
};

const keepTrying = async <T>(
  step: (signal: AbortSignal) => Promise<T>,
  forMs: number,
  pauseMs: number,
) => {
  const controller = new AbortController();
  const { signal } = controller;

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

  return await Promise.race([attempt(), expiry(controller, forMs)]);
};

/**
 * Publishes a recording's chunks: they upload side by side, but each registers only once every chunk
 * cut before it has registered or been given up. So a chunk missing before a listed one is lost, not
 * late, and a replay may pass over it at once. A step still going when its signal aborts is left behind.
 */
export const createChunkQueue = ({ firstMs, pauseMs, registerMs, uploadMs }: ChunkQueueLimits) => {
  let turn: Promise<void> | undefined;

  return {
    add: <Stored>(
      upload: (signal: AbortSignal) => Promise<Stored>,
      register: (stored: Stored, signal: AbortSignal) => Promise<void>,
    ) => {
      const before = turn;
      const first = before === undefined;
      const uploading = keepTrying(upload, first ? firstMs : uploadMs, pauseMs);

      turn = (async () => {
        await before;
        const stored = await uploading;

        if (stored !== null) {
          await keepTrying(
            async (signal) => {
              await register(
                stored.value,
                AbortSignal.any([signal, AbortSignal.timeout(registerMs)]),
              );
            },
            first ? firstMs : registerMs,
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
