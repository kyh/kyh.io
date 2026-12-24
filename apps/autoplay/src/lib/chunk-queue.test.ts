import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, describe, it } from "node:test";
import { setImmediate } from "node:timers/promises";
import { upload } from "@vercel/blob/client";

import { createChunkQueue } from "./chunk-queue.ts";

const PATIENT = { firstMs: 60_000, pauseMs: 1, registerMs: 60_000, uploadMs: 60_000 };
const HASTY = { firstMs: 60_000, pauseMs: 1, registerMs: 60_000, uploadMs: 50 };

const silent = createServer();

silent.listen(0, "127.0.0.1");

await once(silent, "listening");

const address = silent.address();

assert.ok(address instanceof Object);

const handleUploadUrl = `http://127.0.0.1:${address.port}/api/recordings/upload`;

after(() => {
  silent.close();
  silent.closeAllConnections();
});

const failing = (times: number) => {
  let left = times;

  return async () => {
    left -= 1;

    if (left >= 0) {
      throw new Error("upload refused");
    }

    await Promise.resolve();
  };
};

describe("the chunk queue", () => {
  it("registers chunks in the order they were cut, whichever uploads first", async () => {
    const queue = createChunkQueue(PATIENT);
    const listed: number[] = [];
    const late = new AbortController();

    for (const index of [0, 1, 2]) {
      queue.add(
        async () => {
          if (index === 1) {
            await once(late.signal, "abort");
          }
        },
        async () => {
          listed.push(index);

          await Promise.resolve();
        },
      );
    }

    await setImmediate();
    assert.deepEqual(listed, [0]);
    late.abort();
    await queue.settled();
    assert.deepEqual(listed, [0, 1, 2]);
  });

  it("tries an upload and a registration again when they fail", async () => {
    const queue = createChunkQueue(PATIENT);
    const listed: number[] = [];
    const register = failing(1);
    queue.add(failing(2), async () => {
      await register();
      listed.push(0);
    });
    await queue.settled();
    assert.deepEqual(listed, [0]);
  });

  it("goes on without a chunk whose upload never works or never answers", async () => {
    const queue = createChunkQueue(HASTY);
    const listed: number[] = [];

    const uploads = [
      failing(0),
      failing(Number.POSITIVE_INFINITY),
      async (abortSignal: AbortSignal) => {
        await upload("recordings/x/2.webm", "webm", {
          abortSignal,
          access: "public",
          handleUploadUrl,
        });
      },
      failing(0),
    ];

    for (const [index, send] of uploads.entries()) {
      queue.add(send, async () => {
        listed.push(index);

        await Promise.resolve();
      });
    }

    await queue.settled();
    assert.deepEqual(listed, [0, 3]);
  });

  it("asks again when the first chunk's registration never answers", async () => {
    const queue = createChunkQueue({ ...PATIENT, registerMs: 50 });
    const listed: number[] = [];
    let asked = 0;

    queue.add(
      async () => {
        await Promise.resolve();
      },
      async (_, signal) => {
        asked += 1;

        if (asked === 1) {
          await fetch(handleUploadUrl, { signal });
        }

        listed.push(0);
      },
    );
    queue.add(
      async () => {
        await Promise.resolve();
      },
      async () => {
        listed.push(1);

        await Promise.resolve();
      },
    );
    await queue.settled();

    assert.deepEqual(listed, [0, 1]);
  });

  it("waits for the first chunk past the time it gives the rest", async () => {
    const queue = createChunkQueue(HASTY);
    const listed: number[] = [];
    const second = new AbortController();

    queue.add(
      async () => {
        await once(second.signal, "abort");
      },
      async () => {
        listed.push(0);

        await Promise.resolve();
      },
    );
    queue.add(
      async (abortSignal) => {
        abortSignal.addEventListener("abort", () => {
          second.abort();
        });
        await fetch(handleUploadUrl, { signal: abortSignal });
      },
      async () => {
        listed.push(1);

        await Promise.resolve();
      },
    );
    queue.add(failing(0), async () => {
      listed.push(2);

      await Promise.resolve();
    });

    await queue.settled();
    assert.deepEqual(listed, [0, 2]);
  });
});
