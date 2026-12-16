import { chmodSync, cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { build } from "esbuild";

import packageJson from "../package.json" with { type: "json" };

import { PLATFORMS } from "./platforms.ts";

const packageRoot = path.resolve(import.meta.dirname, "..");
const dist = path.join(packageRoot, "dist");
const staged = path.join(dist, "npm");

for (const output of [staged, path.join(dist, "index.js"), path.join(dist, "launcher.js")]) {
  rmSync(output, { force: true, recursive: true });
}

await build({
  bundle: true,
  entryPoints: ["src/index.ts", "src/launcher.ts"],
  format: "esm",
  outdir: dist,
  packages: "external",
  platform: "node",
  target: "node18",
});

mkdirSync(path.join(staged, "bin"), { recursive: true });

cpSync(path.join(dist, "launcher.js"), path.join(staged, "bin", "kyh.js"));

cpSync(path.join(dist, "index.js"), path.join(staged, "bin", "kyh-node.js"));

chmodSync(path.join(staged, "bin", "kyh.js"), 0o755);

for (const file of ["CHANGELOG.md", "README.md"]) {
  cpSync(path.join(packageRoot, file), path.join(staged, file));
}

cpSync(path.join(packageRoot, "..", "..", "LICENSE"), path.join(staged, "LICENSE"));

writeFileSync(
  path.join(staged, "package.json"),
  `${JSON.stringify(
    {
      bin: { kyh: "./bin/kyh.js" },
      dependencies: packageJson.dependencies,
      description: packageJson.description,
      engines: { node: ">=18" },
      files: ["bin", "CHANGELOG.md"],
      license: "MIT",
      name: packageJson.name,
      optionalDependencies: Object.fromEntries(
        Object.keys(PLATFORMS).map((platform) => [`@kyh/cli-${platform}`, packageJson.version]),
      ),
      publishConfig: { access: "public" },
      repository: {
        directory: "apps/cli",
        type: "git",
        url: "git+https://github.com/kyh/kyh.io.git",
      },
      type: "module",
      version: packageJson.version,
    },
    null,
    2,
  )}\n`,
);
