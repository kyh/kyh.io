import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import landmines from "ultracite/oxlint/landmines";
import next from "ultracite/oxlint/next";
import react from "ultracite/oxlint/react";

const nextApps = [
  "apps/autoplay/**",
  "apps/boobounty/**",
  "apps/commuting-clawders/**",
  "apps/kyh/**",
  "apps/policingice/**",
  "apps/stonksville/**",
];

const nodeRun = [
  "scripts/**",
  "apps/commuting-clawders/src/**/*.test.ts",
  "apps/commuting-clawders/mod/{hooks,stream}/*.ts",
  "apps/commuting-clawders/mod/test/*.mts",
  "apps/mod-dev/hooks/*.ts",
  "apps/mod-dev/test/*.mts",
];

const nextMetadataImages = [
  "apps/*/src/app/**/{opengraph-image,twitter-image,icon,apple-icon}.tsx",
];

export default defineConfig({
  extends: [core, react, antiSlop, landmines],
  jsPlugins: landmines.jsPlugins,
  options: { denyWarnings: true, reportUnusedDisableDirectives: "error", typeAware: true },
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    ".claude",
    ".codex",
    ".superset",
    "packages/claude-code-types/claude-code.d.ts",
  ],
  overrides: [
    { files: nextApps, plugins: next.plugins, rules: next.rules },
    {
      files: nodeRun,
      rules: {
        "import/extensions": ["error", "always", { checkTypeImports: true, ignorePackages: true }],
      },
    },
    {
      files: nextMetadataImages,
      plugins: next.plugins,
      rules: { "nextjs/no-img-element": "off" },
    },
  ],
  rules: {
    "typescript/no-floating-promises": [
      "error",
      {
        allowForKnownSafeCalls: [
          { from: "package", package: "node:test", name: ["describe", "it", "suite", "test"] },
        ],
      },
    ],
  },
});
