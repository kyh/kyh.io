import { defineConfig } from "oxlint";
import outtrue from "outtrue/configs/strict.json" with { type: "json" };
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

const nextMetadataImages = [
  "apps/*/src/app/**/{opengraph-image,twitter-image,icon,apple-icon}.tsx",
];

export default defineConfig({
  extends: [core, react, antiSlop, landmines],
  jsPlugins: [...landmines.jsPlugins, ...outtrue.jsPlugins],
  settings: {
    outtrue: {
      alias: { "#/": "src/" },
      primitives: ["src/components"],
    },
  },
  options: { denyWarnings: true, reportUnusedDisableDirectives: "error", typeAware: true },
  ignorePatterns: [
    ...(core.ignorePatterns ?? []),
    ".claude",
    ".codex",
    ".superset",
    "packages/claude-code-types/claude-code.d.ts",
  ],
  overrides: [
    {
      files: ["apps/**", "packages/**"],
      rules: {
        ...outtrue.rules,
        "outtrue/index-in-sync": "off",
        "outtrue/layout-only-classname": [
          "error",
          {
            allow: ["^capitalize$", "^cursor-"],
          },
        ],
        "outtrue/logical-properties": "off",
        "outtrue/text-contrast": ["error", { level: "AA" }],
      },
    },
    { files: ["**/env.ts"], rules: { "node/no-process-env": "off" } },
    { files: nextApps, plugins: next.plugins, rules: next.rules },
    {
      files: nextMetadataImages,
      plugins: next.plugins,
      rules: { "nextjs/no-img-element": "off" },
    },
  ],
  rules: {
    "import/extensions": ["error", "always", { checkTypeImports: true, ignorePackages: true }],
    "node/no-process-env": "error",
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
