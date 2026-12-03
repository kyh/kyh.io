import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { context } from "esbuild";
import { options } from "./build.ts";

let app: ChildProcess | undefined;

const stopApp = async () => {
  const running = app;
  app = undefined;

  if (running === undefined || running.exitCode !== null || running.signalCode !== null) {
    return;
  }

  const exited = once(running, "exit");
  running.kill();
  await exited;
};

const ctx = await context({
  ...options,
  logLevel: "error",
  plugins: [
    {
      name: "restart",
      setup: (build) => {
        build.onEnd(async (result) => {
          await stopApp();

          if (result.errors.length === 0) {
            app = spawn(process.execPath, [options.outfile], { stdio: "inherit" });
          }
        });
      },
    },
  ],
});

await ctx.watch();

const stop = new AbortController();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    stop.abort();
  });
}

await once(stop.signal, "abort");

await ctx.dispose();

await stopApp();
