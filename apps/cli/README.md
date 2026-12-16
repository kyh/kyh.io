# CLI

Personal CLI tool built with [tui](https://tui-sdk.dev) — a sci-fi
terminal dashboard (à la [edex-ui](https://github.com/GitSquared/edex-ui) /
[dex-ui](https://github.com/seenaburns/dex-ui)) that presents projects, work,
and contacts as a HUD of framed panels.

Run `npx kyh` to launch it.

## Layout

- **Header** — identity, live system clock, and an activity spinner.
- **Identity / Status** (left column) — ASCII callsign, bio, and live readouts
  (uptime, location, entry count, link state). Hidden on narrow terminals.
- **Directory** (main) — projects and employment as a navigable, windowed table
  with htop-style row selection.
- **Comms** — press `C` for the contact / uplink channels.
- **Footer** — keybindings and the currently focused target URL.

Keys: `↑↓`/`jk` navigate · `⏎` open · `C` comms · `Q`/`esc` quit.

## Stack

- UI - [tui](https://tui-sdk.dev): one `view(frame)` draws the whole screen from state each frame
- Build - [scriptc](https://scriptc.dev) compiles `src/` to one native executable per platform; [esbuild](https://esbuild.github.io/) bundles the launcher and a JS fallback

## Development

```bash
pnpm install
pnpm dev:cli
```

`dev` is `node --watch src/index.ts`: Node runs the TypeScript, no build step. It needs a real TTY. `pnpm -F kyh test` drives the dashboard headlessly with tui's `createTestApp`.

## Distribution

`npx kyh` installs `kyh` and, of its optional dependencies, the one
`@kyh/cli-<platform>` package npm picks for the machine: a native executable,
so the dashboard needs no Node 24, starts in a few ms and runs in a few MB.

- `pnpm build:native [platform…]` compiles `src/index.ts` with
  [scriptc](https://scriptc.dev) into `dist/native/cli-<platform>/`, a
  ready-to-publish package holding `bin/kyh`. The platforms are `darwin-arm64`,
  `darwin-x64`, `linux-arm64`, `linux-x64` (static musl, so any distro) and
  `win32-x64` (`scripts/platforms.ts`). scriptc links the other targets with
  [zig](https://ziglang.org) 0.16 (scriptc 0.5's runtime packs are built with it; other versions fail the musl or Windows link), so it needs zig on
  PATH; `--host` builds only this machine's, with no zig. The compiler and its
  runtime packs install once into `.cache/`, outside the workspace.
- `pnpm build` stages `kyh` in `dist/npm/`: `bin/kyh.js` runs the native
  binary and falls back to the JS bundle beside it (`bin/kyh-node.js`, Node ≥ 24) where none is installed.

The source package is `private`; a pushed `kyh@<version>` tag publishes from
`dist/` (`.github/workflows/publish.yml`, prepared by the repo `release` skill).
`.github/workflows/cli-native.yml` cross-compiles every target on a pull request
that touches `apps/cli`. scriptc compiles a subset of
TypeScript: no default imports but JSON, no `Intl`, no dependency that needs a
Node island.
