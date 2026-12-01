import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { context } from "esbuild";
import { options } from "./build.ts";

let app: ChildProcess | undefined;

const ctx = await context({
  ...options,
  logLevel: "error",
  plugins: [
    {
      name: "restart",
      setup: (build) => {
        build.onEnd((result) => {
          app?.kill();
          app = undefined;

          if (result.errors.length === 0) {
            app = spawn(process.execPath, [options.outfile], { stdio: "inherit" });
          }
        });
      },
    },
  ],
});

await ctx.watch();
