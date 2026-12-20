---
name: release
description: Bump, changelog and tag the publishable npm packages in this monorepo — `kyh` (CLI), `@kyh/skills`, and `@kyh/tsconfig` — so CI publishes them. Skips packages with no changes since their last release. Use when the user wants to ship npm versions. Args optional: which package(s) and bump type, e.g. "release cli patch", "release skills minor", "release configs patch", "release all".
allowed-tools: Bash(*), Read, Edit, Write
---

# Release

Cut new npm versions of the publishable packages in this repo. A pushed tag publishes; this skill never runs `npm publish`.

## Context

- Repo root: the project root (`${CLAUDE_PROJECT_DIR}`)
- Releasable units (path = where commits "count" for change detection; tag prefix = npm name):
  - **cli** → `kyh` → `apps/cli` → tag `kyh@`
  - **skills** → `@kyh/skills` → `packages/skills` → tag `@kyh/skills@`
  - **configs** → `@kyh/tsconfig` → `packages/typescript` → tag `@kyh/tsconfig@`
- All are public (`publishConfig.access: "public"`).
- `kyh` (the CLI) and `@kyh/skills` have a `build` script; `@kyh/tsconfig` publishes its files as-is — no build.
- **skills** compiles `src/*.ts` to `dist/` with `tsc` (`prepack` runs it, so `pnpm pack` always ships a fresh build); `bin` is `dist/cli.js`.
- **cli** publishes six packages from `apps/cli/dist/`, never from `apps/cli` (its source manifest is `private`), from CI: `pnpm build:native` writes one `@kyh/cli-<platform>` per platform to `dist/native/cli-<platform>/` (scriptc, cross-linked with zig 0.16: `zig version` must answer 0.16.x, the zig scriptc 0.5's runtime packs are built with; other versions fail to link musl or Windows), and `pnpm build` stages `kyh` in `dist/npm/`, a launcher that names all five as `optionalDependencies` at the same version.
- Many internal apps (`@repo/*`) consume `@kyh/tsconfig` via the workspace catalog. Rolling a new version out to **other repos'** catalogs is a separate concern — see the global `publish-and-sync-packages` skill. This skill is npm-only and does not touch downstream consumers.
- Current branch: !`git -C "${CLAUDE_PROJECT_DIR}" rev-parse --abbrev-ref HEAD`
- Working tree: !`git -C "${CLAUDE_PROJECT_DIR}" status --short`

## Arguments

Parse from the user message:

- Which unit(s): `cli`, `skills`, `configs`, or `all`. Default `all`.
- Bump type: `patch`, `minor`, `major`. Default `patch`.
- `--force` to release even if no changes since last tag (otherwise unchanged units are skipped).

If ambiguous, ask in one short sentence before proceeding.

**Sanity-check the bump type against the actual changes** (from the step-1 git log), even when one was passed explicitly. New features, redesigns, new packages, or distribution/install changes → suggest `minor`. Breaking CLI flags/behavior or dropped platform support → suggest `major`. If the requested bump undersells the changes, say so in one sentence and ask before proceeding — a wrong version on the registry can't be unpublished, only superseded.

## Process

CI publishes; this skill prepares the release and pushes its tags. `.github/workflows/publish.yml` runs on a tag `<npm name>@<version>`: it checks the tag names a commit on main whose `package.json` carries that version, builds, and publishes over npm trusted publishing (no token, provenance attached). `kyh` builds on a macOS runner with zig, smokes the darwin-arm64 binary, then publishes the five `@kyh/cli-*` packages before `kyh`. A version already on npm is skipped, so a failed run can be re-run.

### 1. Preflight

Run in parallel:

- `git status --porcelain` — if dirty in unrelated files, surface and ask whether to proceed.
- `git fetch origin main && git status -sb` — must be on `main`, level with `origin/main`. The tag must land on a commit on main, or CI refuses it.
- Current published versions for each candidate unit: `npm view kyh version`, `npm view @kyh/skills version`, `npm view @kyh/tsconfig version`.
- For each candidate unit, find its last tag and changes. Use the unit's path:
  ```
  LAST=$(git tag --list '<tag-prefix>*' --sort=-v:refname | head -1)
  git log --oneline ${LAST:+$LAST..}HEAD -- <path>
  ```
  If the log is empty and `--force` was not passed, **drop that unit** with a note. If every unit drops, stop.

### 2. Bump

For each remaining unit, edit `version` in its `package.json`(s), keeping semver:

- **cli**: `apps/cli/package.json` (the platform packages take this version at build)
- **skills**: `packages/skills/package.json`
- **configs**: `packages/typescript/package.json`

If the published `latest` is ahead of a local file (out-of-band publish), use the published version as the floor and bump from there. A version with a prerelease suffix (`1.2.0-beta.1`) publishes under the `next` dist-tag, not `latest`.

### 3. Changelog

For each remaining unit, prepend an entry to `<path>/CHANGELOG.md` (create if missing; if it has a `## Unreleased` section, retitle that section instead and merge the new bullets into it). Source bullets from `git log --pretty='- %s' ${LAST:+$LAST..}HEAD -- <path>`, dropping merge commits, prior `release:` commits, and pure dep bumps. Format:

```markdown
# Changelog

## <new-version> — <YYYY-MM-DD>

- <commit subject>
```

Terse bullets — sacrifice grammar for concision. If unsure, show the proposed entry before writing.

### 4. Build check

`pnpm install`, then `pnpm -F kyh -F @kyh/skills build` for the units that build, so a broken build stops here rather than in CI. CI builds again from the tag; nothing local ships. `pnpm -F kyh build:native` needs zig 0.16 and is optional here: CI runs it, and `cli-native.yml` already proved it on the PR.

### 5. Commit, push, tag

Single commit covering all bumps + changelogs, pushed to main, then one annotated tag per unit. **Chain every step with `&&`** so a failed commit or push cannot be followed by a tag:

```
git add <path>/package.json <path>/CHANGELOG.md &&
git commit -m 'release: kyh@<v>, @kyh/skills@<v>, @kyh/tsconfig@<v>' &&
git push origin main &&
git tag -a '<pkg-name>@<version>' -m '<pkg-name>@<version>' &&
git rev-list -n1 '<pkg-name>@<version>'   # must equal the release commit
```

Push **one tag per `git push`**: GitHub creates no push event, so no run, when more than three tags arrive in one push. Each tag starts its own run:

```
git push origin '<pkg-name>@<version>'
```

git accepts `@` in tag names (e.g. `@kyh/skills@0.2.0`).

### 6. Watch and verify

`gh run list --workflow publish.yml --limit 3`, then `gh run watch <id> --exit-status` for each tag's run. Once green, `npm view <pkg> dist-tags` must show the new version (for **cli**, also `npm view @kyh/cli-darwin-arm64@<version> version`, which a prerelease under `next` also answers). Registry can lag; retry once after `sleep 5` before flagging.

A red run publishes nothing past its failure, but a native package's run may already have published some platform packages before it. If the cause is in CI or on npm (a missing trusted publisher), fix it and `gh run rerun <id>`; already-published packages are skipped, and the rerun builds from the same commit. If the cause is in the release commit, check `npm view <each package of that release>@<version> version` first: only if every one fails with `npm error code E404` and the failed run's log (`gh run view <id> --log`) shows no `npm publish` that succeeded may you delete the tag (`git push origin :refs/tags/<tag> && git tag -d <tag>`), fix on main, and tag the same version again. If any answers, that version is spent, since a retag would skip it and ship a mix of two commits' builds: fix on main and cut the next patch. Any other failure (a timeout, a 5xx) settles nothing: try again later.

`npm error code ENEEDAUTH` at Publish means the package's trusted publisher is missing or expired (a trust config no publish has used expires). Only the owner can re-create it, with 2FA: hand them `npx -y npm@latest trust github <name> --repo kyh/kyh.io --file publish.yml --allow-publish -y`, then `gh run rerun <id>`.

### 7. Report

```
Released:
  kyh@X.Y.Z                 (tag: kyh@X.Y.Z, run: <url>)
  @kyh/skills@X.Y.Z         (tag: @kyh/skills@X.Y.Z, run: <url>)
  @kyh/tsconfig@X.Y.Z       (tag: @kyh/tsconfig@X.Y.Z, run: <url>)
Skipped (no changes): <unit> (since <last-tag>)
Commit: <sha> (pushed to origin/main)
```

If `@kyh/tsconfig` shipped, remind the user: run the `publish-and-sync-packages` skill to roll the new version into consumer repos' catalogs.
If anything failed, lead with the failure and the exact state (committed? pushed? tagged? which runs green? what is on npm?).

## Rules

- Only CI publishes. Never `npm publish` from a machine: the packages trust `publish.yml` alone, and a local publish carries no provenance.
- Tags go on a pushed commit on main, in an `&&` chain behind a successful commit and push — never as a standalone follow-up line. One tag per push.
- A tag whose run published is final: never move or delete it. If the release was wrong, cut the next patch.
- Never `--force` push or amend prior release commits.
- Skipping unchanged units is the default. Pass `--force` to override.
- Downstream catalog sync across other repos is out of scope — defer to `publish-and-sync-packages`.
- Bootstrap: if no prior tag exists for a unit (e.g. `@kyh/skills` first release), treat its history as the changes, capping changelog bullets at the last 20 commits.
