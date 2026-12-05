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
- Build - [esbuild](https://esbuild.github.io/) bundles `src/` into one ESM file for npm

## Development

```bash
pnpm install
pnpm dev:cli
```

`dev` is `node --watch src/index.ts`: Node runs the TypeScript, no build step. It needs a real TTY. `pnpm -F kyh test` drives the dashboard headlessly with tui's `createTestApp`.

## Distribution

`npx kyh` installs a single pure-JS package that needs Node ≥ 24.
`pnpm build` writes `dist/index.js`, and `tui` (no dependencies of its own) installs
as its one dependency. Publishing happens from `apps/cli` via the repo `release` skill.
