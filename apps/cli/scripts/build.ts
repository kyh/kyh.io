import { build } from "esbuild";
import type { BuildOptions } from "esbuild";

export const options = {
  entryPoints: ["src/index.tsx"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  packages: "external",
  outfile: "dist/index.js",
  banner: { js: "#!/usr/bin/env node" },
} satisfies BuildOptions;

if (import.meta.main) {
  await build(options);
}
