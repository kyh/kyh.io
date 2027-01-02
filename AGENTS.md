# AGENTS.md

**kyh.io** is a personal pnpm + Turborepo monorepo of thirteen _independent_ apps — six Next.js, four Vite SPAs, one terminal CLI, two Claude Code mods. There is no shared data layer, no shared UI package, and no cross-app runtime coupling: each app is its own product. This is the one instruction file for every coding agent, meant to be run, not just read. Claude Code, Codex and the rest all load `AGENTS.md`, here and in `apps/kyh`, which carries its own. Don't add a `CLAUDE.md`: Claude Code then reads that file instead of this one. (`packages/skills/CLAUDE.md` is an asset `@kyh/skills` ships, not this repo's instructions; `claudeMdExcludes` in `.claude/settings.json` keeps Claude Code from loading it.)

## How we work

The same text in every kyh repo: change it in `kyh/init` first, then copy it out. A stricter rule
elsewhere in this repo wins.

- **Test what you changed, once, as you go.** Run the full `pnpm verify` once, before you push, not
  before each commit. Re-run a passing check only when a later change could affect it. Don't
  benchmark or compare old and new unless asked.
- **Go deeper where a mistake is costly**: a schema change or migration, auth, payments, a release,
  or a bug that is hard to reproduce. Check those as much as they need.
- **Do what was asked.** List other problems you notice at the end, and leave them alone.
- **When a request is unclear, pick a sensible default, say which, and keep going.** Ask first only
  when a wrong guess would be hard to undo.
- **Visual work gets a fresh reviewer.** Before you call it done, have a subagent that hasn't seen
  the work critique screenshots of it. Fix what it finds, in two rounds at most.

## Quickstart (headless)

```sh
pnpm install && pnpm bootstrap --yes
pnpm dev:kyh    # → http://localhost:3000
```

That's the whole setup. There is no Docker and no shared database — ten of the thirteen apps run with `pnpm install` alone, and `pnpm bootstrap` sets up the env files and the two local databases. Node 26, pnpm 12 (`packageManager` pins pnpm, which downloads the pinned Node when yours differs); `pnpm dev:commuting-clawders-mod` and `pnpm dev:mod-dev` additionally need the `claude` CLI.

Apps with an `.env.example` read a `.env`, loaded per-app by `dotenv-cli` (a missing file is not an error — the dev server still starts). Each example holds local-dev defaults, with secrets blank or a local-only dummy. `pnpm bootstrap` copies each missing one and pushes the commuting-clawders and policingice schemas to their local `file:local.db`, and is safe to re-run. kyh gets its project images, commuting-clawders and policingice their databases, and autoplay renders a setup checklist until X + fal keys are filled in.

`pnpm dev` starts _everything_ at once via `turbo watch`. Prefer a single `pnpm dev:<app>` — `dev:kyh` and `dev:policingice` both bind :3000 and cannot run together.

## Cloud sessions

The same text in every kyh repo: change it in `kyh/init` first, then copy it out.

Start cloud sessions, on this repo alone or in a project thread, on the "kyh" cloud environment; any
other sets nothing up. Its setup script installs dependencies, writes `.env` from each `.env.example`
with fresh secrets, adds the user Postgres runs as (sessions are root) and links the Vercel Blob
stores without a real key. It starts no process: carry on from the quickstart. Whatever else a cloud
session needs goes there, not in a `SessionStart` hook, which project threads never run.

An app with a Vercel Blob store names it in its `.env.example`: `BLOB_STORE_ID` and, commented out,
`VERCEL_PROJECT_ID`, `VERCEL_ORG_ID` and `VERCEL_GIT_REPO_SLUG` (this repo's name). They are ids, not
secrets. The setup script links every app that has all four, so a new store needs those lines and no
change to the environment. Cloud sessions then read and write the live store. The script skips ids
that name another repo, so a new repo made from `kyh/init` never writes to init's store: replace all
four values, or delete the lines. Never add them where this guide's own rules forbid it.

## Databases and credentials

**policingice develops against a local file.** `TURSO_DATABASE_URL="file:local.db"` in its `.env`, through the native `@libsql/client`. `src/lib/env.ts` refuses any other URL off Vercel (`VERCEL_ENV` `production`/`preview`) unless `ALLOW_REMOTE_DATABASE=1` is set, so `dev`, `build`, `db:push`, `db:studio` and `scripts/` fail fast on a stale remote URL instead of reaching production. Production credentials live only in `apps/policingice/.env.production.local`. A local `next build`/`next start` loads that file too ([Next's env load order](https://nextjs.org/docs/app/guides/environment-variables#environment-variable-load-order)), but `.env`, loaded first by `dotenv-cli`, wins for every key it sets, and the guard refuses the remote URL either way. Only two commands set the flag:

- `db:push-remote` prints the plan and applies it on a typed `y`. `with-env-remote <cmd>` runs a script (`node scripts/enrich-metadata.ts`, …) against production. Both are human-only, and denied to Claude Code in `.claude/settings.json`.
- Locally, everything else is safe: `pnpm -F @repo/policingice with-env node scripts/create-admin.ts <email> <password>` makes a local login for `/admin/*`. Only that script sets `user.is_admin`, the flag every admin check reads; run on an account that already exists, it sets the new password and signs that account out everywhere.

`src/lib/auth-tables.test.ts` in policingice and autoplay is the only check that the hand-written Drizzle mirror of better-auth's tables has every model and field the library reads (matched on export key and property name, not column names); typecheck and lint never touch a database, so keep it when changing either side.

**autoplay has its own Turso database** (clip archive), separate from policingice's. Its `pnpm -F @repo/autoplay db:push` targets that dedicated database and is safe to run; with no `TURSO_DATABASE_URL` the app falls back to an in-memory archive. commuting-clawders has the third (its leaderboard, a local file in dev); no other app has a database. No `.env` is tracked — keep it that way; document new keys in the app's `.env.example`. Claude Code's file tools are denied reading or writing any `.env*` but the examples (`.claude/settings.json`); `pnpm bootstrap` writes the real ones.

## Verify a change end-to-end

Static gate — run before every push:

```sh
pnpm verify       # typecheck · lint · format · test
```

`typecheck` runs `tsrs --noEmit` per app via turbo, `format` is `oxfmt --check` (use `pnpm format:fix` to write), `test` is plain `node --test` in `apps/{autoplay,cli,commuting-clawders,commuting-clawders/mod,kyh,mod-dev,policingice,vis-ml}` — the only apps with tests (the mods' node tests are `*.test.mts` beside their modules; see Apps → Claude Code mods).

**Node runs the TypeScript.** Every test and script runs on plain `node` (`node file.ts`, `node --test`, type stripping): no tsx, no loader, no build step. Type stripping resolves nothing for you, so an import names the file: relative and `#/` imports carry `.ts`/`.tsx` (`import/extensions` and `tsrs`, via `allowImportingTsExtensions`, enforce it everywhere), and syntax must be erasable (`erasableSyntaxOnly` where Node runs code). A package with no `exports` map needs its file path where Node loads it: `next/headers.js` in autoplay's and policingice's `src/lib/auth.ts`. Node runs no JSX either: a test imports only `.ts` modules, so logic a component needs lives in a `.ts` beside it (vis-ml's `route-table.ts`; `router.tsx` only turns it into elements). Nothing renders a component under test, so there is no vitest; add it, beside `node:test`, only for a test that must. The CLI is plain `.ts` on [tui](https://tui-sdk.dev): `pnpm dev:cli` is `node --watch src/index.ts`, and npm gets [scriptc](https://scriptc.dev)-compiled native binaries (`pnpm -F kyh build:native`, one `@kyh/cli-<platform>` package each) behind an esbuild-bundled launcher with a JS fallback, since Node strips no types under `node_modules` (`apps/cli/README.md` → Distribution). The two mods also have `validate` and a `test:mod` that runs their hooks against Claude Code itself (`claude plugin test`), local only. `apps/kyh`'s tests cover `src/lib/`: the markdown/`llms.txt`/404 bodies, the JSON-LD graph and `Accept` negotiation, all of which are pure functions on purpose so they can be asserted without a server.

**Lint is a clean gate.** `oxlint.config.ts` extends the ultracite presets (`ultracite/oxlint/core`, `react`, `next`, `anti-slop`, `landmines`); every rule is an error and `lint` fails on the first one. It runs once, from the root; no workspace has a lint script. It is type-aware (`options.typeAware`, run by the `tsrs` devDependency), so every file it reads sits in a tsconfig: a new script or config file goes in its workspace's `include`. The config adds five things to the presets: it allows `process.env` only in a file named `env.ts` (`node/no-process-env`), scopes `next` to the Next apps, requires the extension on every relative and `#/` import (`import/extensions`), turns `nextjs/no-img-element` off in metadata image routes (`opengraph-image.tsx` draws with `<img>` inside `ImageResponse`; Next's own rule skips those files) and lets `node:test`'s `describe`/`it` float. Sequential awaits are a recursive async step or `Promise.all`, never an `await` in a loop; a type assertion is a zod parse or a guard; external JSON is parsed with zod at the boundary. Fix the code rather than disabling a rule; when a rule is genuinely wrong for a line (a JSON-LD body React can only emit through `dangerouslySetInnerHTML`, a third-party player's sandbox), disable that line with a `// oxlint-disable-next-line rule -- reason` that says why no code fix exists. A directive that no longer suppresses anything fails the lint.

Landmines (`@interfere/landmines`) holds the code to: no prose comments (allowed: functional directives, one single-line `// WARNING:` for a dangerous recurring footgun, TSDoc on exported API); no annotated return types (pin a contract with `satisfies` or a typed variable: `const f: (a: A) => T = (a) => …`, which also types a recursive function); no test doubles (no patched globals or stubbed modules: `apps/kyh`'s tests run with Node's real `localStorage` via `--experimental-webstorage`, `apps/autoplay`'s live test serves feeds and X from a local HTTP server, with `X_API_URL` pointing the X client at it); no fixed sleeps, retries or raised timeouts in tests; tests named `*.test.ts` beside their subject or in the package's `test/`. Why something is the way it is goes in the commit or PR, not a comment.

`verify` does not build. CI (`.github/workflows/ci.yml`) runs the same four checks, builds the two published packages that have a build (`kyh`, `@kyh/skills`), then rebuilds `apps/commuting-clawders/mod/dist` and fails if it differs from what's committed; Vercel builds the web apps on every PR. CI's `smoke` job builds `apps/kyh`, starts it with `next start` and runs `pnpm smoke` against it: `/` in HTML and Markdown, `/markdown`, `/llms.txt`, `/openapi.json`, `/sitemap.xml`, `/showcase`, and the 404s for an unknown page and API path. Run it locally against `pnpm dev:kyh` or a started build; `SMOKE_URL` points it at a deployment.

Runtime — drive the real app with `pnpm e2e`:

```sh
pnpm e2e --list         # the feature map: each flow, its app, how to start it, its route and files
pnpm dev:kyh              # start the flow's app, in another shell
pnpm e2e kyh-themes     # or several, an app's name for all of its flows, or --all
```

Each flow writes `.evidence/<flow>/` (`before.png`, `after.png`, `a11y.txt`, `result.json` with the words it saw). Look at `after.png` and cite the evidence in the PR; no flow covers the change? Add one to `scripts/e2e/flows.ts`. An app on another port: set `E2E_<APP>_URL`. No Playwright Chromium: `pnpm exec playwright install chromium`, or set `E2E_CHROMIUM` to one. An app with no flow is driven by hand, with whatever browser agent you have. What each check proves is in the `practices-development` skill.

## Platform matrix

| App                      | Dev command                       | Port                        | Agent-verifiable at runtime?                           |
| ------------------------ | --------------------------------- | --------------------------- | ------------------------------------------------------ |
| `kyh`                    | `pnpm dev:kyh`                    | 3000                        | **Yes** — `pnpm e2e kyh`, `pnpm smoke`; has tests      |
| `policingice`            | `pnpm dev:policingice`            | 3000 (conflicts with `kyh`) | **Yes** — local DB; `/admin/*` after `create-admin`    |
| `stonksville`            | `pnpm dev:stonksville`            | 3004                        | **Yes** — headless, no config                          |
| `autoplay`               | `pnpm dev:autoplay`               | 3005                        | OFF AIR screen yes; live TV needs X + fal keys         |
| `boobounty`              | `pnpm dev:boobounty`              | 3006                        | **Yes** — `pnpm e2e boobounty`                         |
| `kwadrants`              | `pnpm dev:kwadrants`              | 5173 (Vite, auto-increment) | **Yes** — `pnpm e2e kwadrants`                         |
| `tc`                     | `pnpm dev:tc`                     | 5173 (Vite, auto-increment) | **Yes**                                                |
| `vis-ml`                 | `pnpm dev:vis-ml`                 | 5173 (Vite, auto-increment) | **Yes** — also has unit tests                          |
| `covid-19`               | `pnpm dev:covid`                  | 5173 (Vite, auto-increment) | **Yes** — plain JS, no `typecheck` task                |
| `commuting-clawders`     | `pnpm dev:commuting-clawders`     | 3016                        | **Yes** — after `pnpm bootstrap` (local file)          |
| `cli`                    | `pnpm dev:cli`                    | —                           | Headless via `createTestApp` (its tests); TTY to look  |
| `commuting-clawders/mod` | `pnpm dev:commuting-clawders-mod` | — (loads into `claude`)     | Hooks yes, headless: `test:mod`; the pane needs a TTY  |
| `mod-dev`                | `pnpm dev:mod-dev`                | — (loads into `claude`)     | **Yes** — headless: `claude -p --resume <id> "/score"` |

The Vite apps all default to 5173 and auto-increment when it's taken; read the dev log for the port actually chosen rather than assuming.

## Rules that matter

- **Follow the upstream guide, and record it.** A tooling convention here follows the tool's own documented practice. The `practices-tooling` skill (`.agents/skills/`) says how this repo does each thing and links the public page it follows; it loads when you work on tooling. Read the linked page before building, since the link is the source of truth. Adding or changing a convention means adding or changing its row in the same commit. No row without a link.
- **oxlint + oxfmt, not ESLint + Prettier.**
- **No `any`, no non-null `!`, no `as` casts in new code.** Kebab-case filenames for TS/TSX. Make illegal states unrepresentable. Pre-existing `!` survive across the apps (mostly bounded index or `.has()`-guarded map reads) — don't add new ones; do delete one when you're already in the file.
- **`#/` subpath imports, never tsconfig `paths`.** An app's alias is `"#/*": "./src/*"` in its own `package.json` `imports`; code imports `#/lib/foo.ts`, `#/components/x.tsx`. Node, TypeScript, Turbopack, Vite and esbuild all read that one map, so there is no `resolve.alias` either. The apps share no code, so nothing imports across workspaces. `#/` needs Node 24.14 / 25.4+ and TypeScript 6.0+ ([Node: subpath imports](https://nodejs.org/api/packages.html#subpath-imports)).
- **Scripts live in the root `scripts/`.** One stays in its workspace only when it is a step of that workspace's own command, or runs on its code and packages.
- **Dates render through a fixed time zone.** `apps/policingice/src/lib/format.ts` formats in UTC so server and client agree; never inline `toLocaleDateString()` in a server-rendered component. (`apps/kyh`'s PST clock is deliberate and client-only.)
- **Server Actions own their invariants.** A policingice action reads current state from the database and derives the next one — it never trusts client-supplied "current" values. See `toggleIncidentStatus` in `src/lib/admin-action.ts`.
- **Env is parsed, not sprinkled.** `apps/policingice/src/lib/env.ts` is the single boundary; a missing optional key disables its feature instead of crashing boot. Turbo runs every task in strict env mode, so a build sees only what a `turbo.json` declares: a new key goes in the app's `src/lib/env.ts` _and_ in that app's `turbo.json` `build.env`, with its `.env.example` line. An unset key needs a fallback at its reader: kyh's `src/lib/public-assets.ts` returns a local placeholder rather than interpolating `undefined` into a `next/image` src, which would 500 the page.
- **Every Next app runs `cacheComponents` + `partialPrefetching`.** No `dynamic`/`revalidate` segment exports: cache with `"use cache"` + `cacheLife` (and `cacheTag`, expired by the write that changes it). A `GET` route that reads nothing of the request prerenders at build, so one that must answer per request starts with `await connection()`. A `[param]` page that calls `notFound()` exports `ensureStatic = "navigation"`, or an unknown param answers 200.
- **Plans live in GitHub Issues, never in-repo markdown.** No `plans/`, no `ROADMAP.md`.

## Commands

```bash
pnpm dev:<app>     # dev server for specific app
pnpm build         # build all
pnpm verify        # typecheck · lint · format · test — run before pushing
pnpm smoke         # drive a running apps/kyh: pages, Markdown, llms.txt, OpenAPI, 404s (CI runs it)
pnpm e2e <flow>  # drive a feature in a browser; evidence in .evidence/ (--list, --all)
pnpm lint          # lint all (oxlint)
pnpm lint --type-check # the same plus type errors: the quick check while editing; run typecheck once on a fresh clone first
pnpm typecheck     # typecheck all
pnpm format        # check formatting (oxfmt); format:fix writes
pnpm test          # run tests (the apps listed under Verify)
```

## Map

- `apps/{kyh,policingice,stonksville,autoplay,commuting-clawders,boobounty}` — Next.js 16 · `apps/{kwadrants,tc,vis-ml,covid-19}` — Vite SPAs · `apps/cli` — tui CLI (Node) · `apps/{commuting-clawders/mod,mod-dev}` — Claude Code mods (function hooks plugins)
- `packages/{typescript,skills}` — published npm artifacts (`@kyh/tsconfig`, `@kyh/skills`), not internal libraries
- `packages/claude-code-types` — the mods' pinned plugin API and hooks tsconfig (see Apps → Claude Code mods)
- `packages/skills/skills/` — the in-repo agent skill store; `packages/skills/src/install.ts` (built to `dist/` on pack, run by `kyh-skills install`) copies it (and `external-skills.json`) into `~/.agents` / `~/.claude`
- `docs/mac-setup/` — machine setup notes (not a workspace)
- `apps/policingice/src/lib/` — `auth.ts` (better-auth), `admin-action.ts` / `incident-action.ts` (Server Actions), `incident-query.ts` (`"use cache"` reads), `env.ts`, `format.ts`
- `apps/{policingice,autoplay}/src/db/drizzle-schema.ts` — the two Drizzle schemas in the repo (separate Turso databases)
- `scripts/og-video.ts` — `pnpm og:video <kyh [theme|all]|stonksville|commuting-clawders|autoplay>` records an app's `og:video` (`public/og/*.mp4` + poster), stepped at 30fps in headless Chromium at 2x; needs ffmpeg and Playwright's Chromium (`pnpm exec playwright install chromium`, once). kyh, stonksville and commuting-clawders are the real running app (kyh under `next dev -p 3100`, since `window.city` is dev-only; the others `next start` on 3004 / 3016), each clip's last beat crossfaded over its first so it loops; kyh records the showcase's opening (the town going up from downtown out while the camera pulls back, from its first frame, the theme picked first in the dock's themes menu on the homepage), the logo and "Kaiyu's corner of the internet" coming up over the finished town, once per theme; every page of the site serves the clip for the calendar's theme today as `og:video`, with its `VideoObject` in the layout (`src/lib/todays-video.ts`, cached hourly). Autoplay's is a drawn scene (`scripts/og-video/autoplay.html`), since its real page is OFF AIR without keys. Never part of `verify` or a build; bump the app's `uploadDate`/`duration` beside its metadata when you re-record
- `apps/kyh/AGENTS.md` — kyh's rules and module map · `.claude/skills/release/` — the npm release workflow
- `.agents/skills/practices-{development,tooling}/` — what counts as proof, and the upstream practice behind each convention (symlinked into `.claude/skills/`)

## Apps

### kwadrants (`apps/kwadrants`)

2x2 matrix canvas editor using react-konva.

**Stack**: React, Vite, Konva, Tailwind v4, motion

**Features**:

- Draggable tags + images on canvas
- Editable axis labels (click to edit)
- Quadrant color customization
- Grid options (none/squares/dots)
- Layout modes: axis (labels at axis ends) vs edge (labels as headers)
- Floating draggable panel snaps to 4 corners
- Export to PNG/JPEG
- State persisted to localStorage

**Key files**:

- `src/lib/kwadrant-context.tsx` - state management
- `src/components/canvas/` - Konva canvas components
- `src/components/ui/floating-island.tsx` - draggable toolbar

### cli (`apps/cli`)

Personal CLI tool on [tui](https://tui-sdk.dev). `src/app.ts` holds the view and keys apart from the terminal, so `src/app.test.ts` drives it with tui's `createTestApp` (press keys, read the screen) and `src/index.ts` only runs it. Develops on Node 24+ (tui's floor); the published native build needs no Node beyond the launcher's. tui is a Vercel Labs experiment: pin it and expect API churn.

### autoplay (`apps/autoplay`)

Your feeds as live TV channels of AI-generated video. CH 01 is the owner's X
(`OWNER_X_USERNAME`): live while the owner watches — and recorded to Vercel
Blob as it plays — which everyone else follows ~20s behind, or replays later.
Sign-up is invite-only: codes are `invite_code` rows, minted with `pnpm -F @repo/autoplay invite`.
Signing in with X gives a lineup of your own channels, one per connected
source: your X (unless you are the owner), Gmail newsletters, a feed URL,
YouTube subscriptions. A channel is a MiniMax H3 Max Director session
(`minimax/h3-max/director`) opened in the viewer's browser over WebRTC via
`/api/fal/proxy`, opened on one of the formats in `src/lib/prompt.ts` (sitcom, satirical news, pirate TV, anime news); the programming sends the next item ten seconds after the previous one reaches the screen.
Rules: best first (each kind's adapter ranks: X by engagement via personalized
trends then the home timeline above `MIN_SCORE`; mail and feeds by recency;
YouTube by views), never twice (`aired_item`), budgeted ($20 a day a viewer,
$50 the station, priced from `live_session` — the sessions and heartbeats the
proxy relays — and checked before a session is negotiated; X reads priced
into `source_read`, $10 a day the station, served between buys from
`source_cache`, which every instance shares).

**Stack**: Next.js, Tailwind v4, zod, Drizzle + Turso, better-auth (X social
provider for sign-in, Google linked for grants), Base UI dialogs,
`@fal-ai/client` realtime + `@fal-ai/server-proxy` — the policingice stack, on
autoplay's own database (its `db:push` is safe; sign-in
needs the DB, aired items fall back in-memory). Port 3005.

**Key files**:

- `src/lib/lineup.ts` - a viewer's channels: the public owner channel + their `source` rows; auto-creates sources from grants; resolves live vs replay
- `src/lib/live.ts` - programming: next item via the adapter, never-twice, daily budgets
- `src/lib/reads.ts` - the read cache every instance shares, and the ledger of paid X reads the read budget is counted from
- `src/lib/sources/` - one adapter per kind (`x`, `gmail`, `rss`, `youtube`); `types.ts` is the Item contract
- `src/components/live-screen.tsx` - the director session: opens via the proxy, paces prompts off the picture, closes when idle, records CH 01
- `src/lib/recorder.ts` / `src/lib/recordings.ts` / `src/components/replay-screen.tsx` - one webm per program to Blob; the replay loops the newest
- `src/app/api/fal/proxy/route.ts` - gated fal proxy (signed-in, within budget, director endpoint only); records the sessions and heartbeats it relays as the meter
- `src/db/drizzle-schema.ts` - better-auth tables + `invite_code` + `source` + `aired_item` + `live_session` + `recording` + `recording_file` + `source_cache` + `source_read`
- `src/lib/auth.ts` - better-auth config (X sign-in, Google as a linkable grant with per-source scopes)
- `src/lib/x-account.ts` / `src/lib/grants.ts` - read/refresh the X and Google grants
- `src/components/tv.tsx` - the TV chrome: ch−/ch+, static, status bar, sources dialog
- `.env.example` - every key documented; app boots without them and shows OFF AIR

### kyh (`apps/kyh`)

Main website, and the agent-facing surface (`/markdown`, `/llms.txt`, JSON-LD).
Also `/showcase`, a three.js town of the projects, and site-wide theming,
multiplayer cursors and easter eggs. Rules and module map: `apps/kyh/AGENTS.md`.

### boobounty (`apps/boobounty`)

Meme site at boobounty.com: honeypot pentesting for AI companies, laid out
as a tabloid ad (blackletter masthead, Anton headlines, Fraunces text, Plex
Mono labels, rules and columns; copy lives in `src/app/page.tsx`). In the
description, "Taiwanese 7s" and "r/agi" open hover cards
(`src/components/standfirst.tsx`, Base UI popovers); `public/agent-*.jpg`
are generated photos of fictional people, paged with prev/next. The lead
photo is a procedural three.js honey jar (no model files) labeled "boo",
printed as a four-color halftone. Dragging the dipper lifts it out and
drizzles honey where it is carried; it runs dry and refills back in the jar.
Dragging anything else turns the jar; left alone it sways, then settles. The
caption (`src/components/lead-photo.tsx`) follows the dipper. Port 3006.

- `src/lib/honeypot/models.ts` - jar, honey, dipper, drip geometry and materials
- `src/lib/honeypot/scene.ts` - renderer, lights, input, opening drizzle, loop, teardown
- `src/lib/honeypot/dipper.ts` - carrying the dipper: lift, follow, lean, return, its load
- `src/lib/honeypot/honey-drops.ts` - the stream, its coil, drizzled puddles
- `src/lib/honeypot/sticker.ts` - the label, in `public/fonts/permanent-marker.woff2`
  (Apache 2.0); transparent so the honey's refraction doesn't mirror it
- `src/lib/honeypot/halftone.ts` - the print pass: off screen, then CMYK dot
  screens with the paper as white; the canvas multiplies its ink onto the
  page, so the dots sit on the crumpled, stained paper (`globals.css`)
- Three can't show one transmissive mesh through another, so the honey
  refracts and the glass is a transparent shell with a fresnel shader.
- `public/honeypot.png` (the no-WebGL fallback) and `src/app/opengraph-image.jpg`
  (the share card, under 300KB so WhatsApp shows it) are captures of the
  page. Recapture both after changing the look.

### policingice (`apps/policingice`)

Crowdsourced ICE incident documentation. Next.js, Drizzle + Turso, better-auth.

### stonksville (`apps/stonksville`)

Realtime trading chart game. Next.js, canvas-based candlestick rendering. Replays real S&P 500 daily history, one trading day per 5s grid cell. The CSV lives in Vercel Blob, served by `/api/spx` (seeds itself from Yahoo Finance on first request, reads Yahoo directly without a store) and refreshed by a weekday Vercel Cron hitting `/api/cron/spx`. `src/lib/spx-source.ts` fetches and stores it; `src/lib/price-engine.ts` synthesizes the intraday ticks; `src/lib/game-state.ts` keeps the grid in log-price rows.

### commuting-clawders (`apps/commuting-clawders`)

The folder is the leaderboard site; `mod/` inside it is the Claude Code mod
(see Claude Code mods below), and the paths below are the mod's. The mod opens the **Commuting Clawders**
pane, a self-playing endless runner starring Clawd that runs while Claude
works, and posts each run to a shared leaderboard. No slash
commands: the pane opens on session start.

- Picture: `world/` is a three.js game (procedural only, no model files)
  rendered in the installed Chrome, headless, by `stream/stream.ts`, which
  the pane spawns with `$.process.spawn` while it is drawn. Chrome is spawned
  directly (`stream/chrome.ts`, no driver) on a throwaway profile, with
  `--remote-debugging-pipe` so it dies with the streamer even on SIGKILL. The page posts each frame's RGBA; the
  hooks poll `GET /frame` over a Unix socket (numbers in `x-` headers, cells
  in the body: hooks can't import zod). kitty/Ghostty get an `Image` reading
  an RGBA file; elsewhere quadrant `Raster` cells, and the world switches to
  its coarse look (flat surfaces, nearer fog, bigger Clawd, no HUD). The
  Chrome → Node copy of each frame bounds the frame rate, so frames are
  sized to what the terminal shows (`frameSize`), and the page keeps one in
  flight.

- Ships built: `pnpm build` writes `dist/` (the world via `vite build`, the
  streamer bundled to `dist/stream.mjs`, run with `node`), and `dist/` is
  committed. An installed plugin gets no `node_modules` (Claude Code skips
  pnpm lockfiles and `workspace:` deps), so the mod has no runtime
  dependencies. Rebuild and commit after changing `world/` or `stream/`.
  Users install from `.claude-plugin/marketplace.json` at the repo root
  (marketplace `kyh`).
- Runs (`hooks/run.ts`): `turn.start` starts or carries one, every
  `turn.step`'s `output_tokens` (subagents' included) is its score, and the
  main loop's `turn.complete` starts a 5s grace. A prompt within it carries
  the run on; past it the run is over, the world freezes, and the next run
  starts a fresh game. The hooks send `active` and `tokens` down with each
  poll; the HUD pill shows the tokens.
- Leaderboard: the site, `apps/commuting-clawders` itself
  (`@repo/commuting-clawders`), a Next.js app on Vercel at
  `clawders.kyh.io` with its own Turso database (Drizzle; `db:push` is local,
  `db:push-remote` production). It takes `POST /runs` and lists each
  player's best inside a live demo (the pane's `[Leaderboard]` prints it
  in the terminal): a scripted Claude Code session
  (`src/lib/demo.ts`, a pure function of time) driving the real game, which
  the site imports from the mod (`@repo/commuting-clawders-mod/world` → `world/mount.ts`;
  `world/view.ts` is the drawing both it and the streamed page share) along
  with `hooks/run.ts` for the status line. The hooks post to `leaderboardUrl` under `playerName`
  (else git's `user.name`); `leaderboard: false` stops posting. Anyone can
  post, so the zod schema bounds every number.
- Release: installs update only when `.claude-plugin/plugin.json`'s
  `version` changes; bump it to ship. CI rebuilds `dist/` and fails on a
  diff. The idle status line always says where runs post (`posting as …`),
  since the name defaults to git's `user.name`. `POST /runs` refuses more
  than 500 tokens a second of run (plus a 4,000 head start) and more than 20
  posts per IP (hashed with the day) in 10 minutes. Windows is refused in the
  pane: the streamer needs a Unix socket.

**Key files**: `hooks/register.tsx` (hooks, runs, streamer, blits),
`hooks/run.ts` (run state, grace, status line), `hooks/screen.ts` (socket,
frame parsing), `hooks/game.ts` (runner simulation + autopilot, shared with the
world), the site's `src/` (route, zod run schema, standings query, page),
`world/` (three.js scene; `vfx.ts` particles off game-state changes),
`stream/` (Chrome launch, world files, frame → RGBA or cells), `types/index.d.ts` (the `$.state` contract).

### mod-dev (`apps/mod-dev`)

Claude Code mod (see Claude Code mods below). Holds Claude to one rule:
never say a change is done before it's proven: verified after the last edit,
run end to end where it runs, idiomatic to this codebase and its libraries'
installed docs. `/score` shows the scorecard on demand.

- Evidence is mechanical: the session's tool calls (subagents' included) make a
  ledger of edits and checks. Bash commands are classified by what they run
  (`pnpm test`, `tsc`, `agent-browser`, `sed -i`, heredoc and inline-script
  writes); a check counts only if it passed after the last edit.
- Needs come from the nearest `package.json` of each edited file: `static`
  where it has a typecheck or lint script, `test` where it has `test`, `e2e`
  for a source file of a package that runs (`dev`, `start`, `session`,
  `preview`). Docs need nothing. A check aimed at packages (`-F name`,
  `workspace name`, `cd dir`) counts for those it names, and one aimed at
  none for all; each kind shows its worst package. A check Claude can't run is waived
  by a reply line `Unverified: <check> — <why>`; the reviewer judges the reason.
- The gate (`classic.Stop`): Claude stopping with edits is sent back while a
  needed check is missing, then while the reviewer finds it not ready, at most
  3 times per prompt. A question to the person passes. The ship gate
  (`classic.PreToolUse`) refuses `git push`, `gh pr create` and the GitHub
  MCP's PR tool until the reviewer finds the change ready (a failed review holds
  them too). `gate: false` turns
  both off. The bar is told to Claude once, at `classic.SessionStart`.
- The reviewer is `$.model.complete` with a fresh context, never the session's
  reasoning, in two parts (`hooks/review.ts`, effects passed in as ports): a
  looker on `lookModel` (sonnet) answers with `read:`, `grep:` and `list:`
  lines (up to 8, 3 rounds) that the mod runs read-only inside the repo, then
  the judge on `model` (opus) scores in one call. An e2e step counts only if it
  reached the changed code. Every fix
  must cite a source (`path:line`, an instruction file, a doc under
  `node_modules`, a URL, or `ledger`); uncited fixes are dropped. A ready
  change is reviewed once per diff and checks; a not-ready one again once
  Claude answers it.
- Risk sets the bar for confidence (low 7, medium 8, high 9); the other scores
  need 7; any score of 4 or less is not ready. `claude -p --resume <id> "/score"`
  exits 0 only when ready.
- Shows: a band above the prompt (each needed check, the verdict and scores,
  `[Details]`), a pane (`mod-dev`: scores as bars, the checks with their
  commands, fixes with sources) and the status line.

**Key files**: `hooks/register.tsx` (hooks: the gates, `/score`, band and pane
layout), `hooks/proof.ts` (needs per package, which checks count for which,
waivers, what the gate tells Claude), `hooks/review.ts` (the looker and the
judge), `hooks/look.ts` (the looker's reads), `hooks/board.ts` (signs, colors,
score rows, the status line), `hooks/grade.ts` (the rubric, the
prompt, parsing the answer and its sources, the verdict, the scorecard),
`hooks/evidence.ts` (the ledger, freshness), `hooks/commands.ts` (what each
command means), `hooks/shell.ts` (command lines into words), `hooks/git.ts`
(the diff script, fingerprints), `types/index.d.ts` (the `$.state` contract).

### Claude Code mods (`apps/commuting-clawders/mod`, `apps/mod-dev`)

Plugins of function hooks, not web apps. Both share one layout; keep it that
way when adding a mod.

- `.claude-plugin/plugin.json` (manifest, `userConfig`), `hooks/hooks.json`
  naming one module, `hooks/register.ts(x)` holding only the hooks: the glue
  between `$` and pure modules beside it (`hooks/*.ts`) that import nothing
  from `claude-code`. A mod that keeps `$.state` declares it in
  `types/index.d.ts`, named by the manifest's `types`.
- Load: `pnpm dev:<mod>` (`claude --plugin-dir apps/<mod>`), or
  `CLAUDE_CODE_PLUGIN_DIRS` in `~/.claude/settings.json` for every session and
  the desktop app. An interactive session hot-reloads the folder on save.
- Tests split by extension. `*.test.mts`, each beside its module: the pure
  modules under node (`pnpm test`, CI). `test/*.test.ts`: the hooks under `claude plugin test`
  with the engine mocked beneath (`test:mod`, local; needs `claude`). The kit
  loads every `*.test.ts` and `*.test.tsx` (never `.mts`) and refuses
  `node:` imports, so node tests can't share the extension. Both names pass
  landmines' `test-file-names`; never `.spec.ts`.
- `pnpm typecheck` runs each config `tsconfig.json` references (it holds no
  files, so editors and the linter find every file's own):
  `tsconfig.node.json` (pure modules + node tests, node types) and
  `tsconfig.plugin.json` (hooks + `*.test.ts`, extending
  `@repo/claude-code-types/tsconfig.json`); commuting-clawders adds
  `tsconfig.world.json` (the browser world). `validate` is
  `claude plugin validate .`.
- `packages/claude-code-types/claude-code.d.ts` is the plugin API pinned from
  the Claude Code version on its first line, shared by every mod; lint and
  format skip it. Refresh after an update from the copy the engine lays in a
  loaded mod's gitignored `.claude-plugin/types/claude-code/index.d.ts`.

### tc, covid-19, vis-ml

Other project apps.
