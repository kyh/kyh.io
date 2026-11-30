# @kyh/tsconfig

Shared TypeScript configs.

## Install

```bash
pnpm add -D @kyh/tsconfig
```

## Usage

```jsonc
// tsconfig.json
{
  "extends": "@kyh/tsconfig/base.json",
  "include": ["src"],
}
```

Configs:

- `base.json` — strict, `noUncheckedIndexedAccess`, bundler resolution, `noEmit`
- `dom.json` — `base.json` plus the `DOM` and `DOM.Iterable` libs, for code that runs in a browser
- `node.json` — `base.json` plus the settings Node.js recommends for
  [type stripping](https://nodejs.org/api/typescript.html#type-stripping): `NodeNext`,
  `rewriteRelativeImportExtensions`, `erasableSyntaxOnly`, `verbatimModuleSyntax`

Use `node.json` where plain `node file.ts` runs the code: relative imports carry `.ts`, and
enums, runtime namespaces and parameter properties are errors. A bundled app that type-checks
such a package from source stays on `base.json` and sets `allowImportingTsExtensions`.

The presets hold only what depends on TypeScript itself. Settings a framework owns stay in the
app's own tsconfig: `jsx`, the Next plugin, `vite/client` types, Expo's and WXT's own presets.
An app's `compilerOptions` override a preset's, so a TypeScript upgrade is never blocked on this
package. Needs TypeScript 5.8 or newer.

All three are for **workspace packages and apps**. Point their
`exports` straight at source (`"." : "./src/index.ts"`) and give them no build step: tsserver
and the bundler both follow `exports` and read the `.ts`, so emitting `.d.ts` for them produces
artifacts nothing resolves.

Packages **published to npm** should not extend this at all — they inline their own tsconfig so
they build without depending on a shared workspace config.
