# Changelog

## 0.4.0 — 2027-01-01

- add the UICapsule MCP server; it serves the UI skills as `uicapsule:<skill>` (Claude Code 2.1.331+, not Codex)
- drop the seven skills it serves: animation-vocabulary, apple-design, emil-design-eng, improve-animations, frontend-design, vercel-composition-patterns, vercel-react-best-practices
- drop animate, find-animation-opportunities, review-animations (Emil folded them into emil-design-eng and improve-animations) and ask-emil
- add the database-deslop skill (reylosql)

## 0.3.1 — 2026-12-20

- add the socratic-tutor skill (janestreet)

## 0.3.0 — 2026-12-09

- installer rewritten in TS, built to `dist/` (bin `dist/cli.js`); zod-parsed manifest + external-skills.json
- drop own `pr`, `sync-conventions`, `update-all` (install prunes them)
- sync emil dev pack (animate, ask-emil, find-animation-opportunities, improve-animations) + shadcn
- all stable mattpocock engineering + productivity skills (implement-spec, pr, retro, wizard, to-questionnaire, wait-what, writing-for-agents)
- cut sandbox x3, cloudflare-one x2, email-service, better-* x3, mattpocock code-review
- CLAUDE.md: no prose comments (lint-enforced), no annotated return types

## 0.2.3 — 2026-11-11

- CLAUDE.md: build features in, don't bolt on; propose the refactor first when clean needs one

## 0.2.2 — 2026-11-10

- drop `ai-elements` and `make-interfaces-feel-better`
- install prunes every unlisted skill, incl. from repos dropped from external-skills.json
- `i` alias for `install`

## 0.2.1 — 2026-10-10

- drop hand-installed skills from unmanaged

## 0.2.0 — 2026-10-05

- CLI: `npx @kyh/skills@latest install` installs and updates everything; `check` reports drift. Replaces the `npm i -g` postinstall
- own skills + CLAUDE.md are copied (npx cache dirs are pruned, links would dangle); `~/.agents/.kyh-skills.json` records what was copied so dropped skills are removed and local CLAUDE.md edits get a .bak
- old symlinks into a global install or working copy are replaced or removed
- external-skills.json: exact skills per repo instead of `-s '*'`; link.mjs prunes any other skill from a listed repo so every machine converges (removals sync)
- external-skills.json: `unmanaged` for hand-installed skills; check:external checks per skill (unlisted / not installed / untracked)
- pr: merge push + pr-lifecycle — commit, push, open PR, watch checks (`gh pr checks --watch`) and fix bot reviews until clean
- drop architect, librarian, simplify-lifecycle skills (agents stay); drop all custom agents (architect, librarian, review, frontend)
- link.mjs: remove stale links to skills/agents dropped from the package
- curated set: drop turnstile-spin, sandbox-sdk, writing-great-skills; add sandbox-next, sandbox-stable, sandbox-migrate-to-next
- mcp.json: add motion MCP server (token via `${MOTION_TOKEN}`)
- update-all: Expo pins and real gates
- CLAUDE.md: comments rule (minimal, only why)
- lint on full ultracite presets; skills CLI ^1.7.0

## 0.1.5 — 2026-07-24

- CLAUDE.md: idiomatic-first rule — follow language/framework conventions, look up current practice instead of writing from stale memory
- CLAUDE.md: drop model routing table (cost/intelligence/taste rankings, gpt-5.5 wrapper pattern)
- sync init agent-workflow patterns
- update packages

## 0.1.4 — 2026-07-18

- sync-conventions: add db tooling (drizzle push scripts + .env.production.local), secret hygiene, oxlint type-safety rules, and shared-UI/config checks; encode fixing caveats (no live push:remote, no cross-repo token copy)

## 0.1.3 — 2026-07-17

- link.mjs: upgrade content-identical copies to symlinks (self-heal drift); probe symlink support once to avoid churn where unsupported

## 0.1.2 — 2026-07-17

- sync CLAUDE.md + curated skill list with global state
- CLAUDE.md: GitHub-Issues plans policy
- external-skills: emilkowalski/skill → /skills; add jakubkrehel/skills; drop remotion-dev/skills
- remove tsconfig internal-package.json; strip JSON comments
- require node >=24; detect out-of-band installs in drift check

## 0.1.1 — 2026-06-25

- sync curated 3p skill list + CLAUDE.md with local install (#31)
- add check:external drift check (lock vs curated list)
- remove mcp.json
- backport update-all git add -u fix to source
- scope sync-conventions to patterns only
- remove publish-and-sync-packages skill
