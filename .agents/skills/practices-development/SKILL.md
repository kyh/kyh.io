---
name: practices-development
description: How this repo expects work to be done and proved (which tooling lives with the developer, which lives in the repo, and what counts as proof a change works). Use before verifying a change end to end, writing a PR's evidence, or adding agent tooling to the repo.
---

# Development practices

How this repo does it, and where each choice is documented. This file is a pointer: install steps, flags and usage live at the linked source, which stays current. Read them there; don't copy them here.

- **Read the linked page before you build.** The link is the source of truth, not the row. If upstream has moved on, follow upstream and update the row.
- **Change the row with the code.** Adopting, dropping or changing a convention changes its row in the same commit.
- **No row without a link.** Where upstream is silent, the row points at the file the choice rests on.

## The repo's tooling and the developer's

| Practice                                                                                                                                                                                                                                                                                                                       | Where                                | Upstream                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ | ------------------------------------------------------------- |
| The repo commits only what every contributor needs: the `practices-*` skills, `release`, its own scripts and agent settings. Workflow skills and the browser agent are each developer's choice: install them at user level, never into `.agents/skills/`. `packages/skills` is a product this repo publishes, not its tooling. | `.agents/skills/`, `.claude/skills/` | [skills CLI](https://github.com/vercel-labs/skills)           |
| Recommended: Matt Pocock's engineering skills, for planning, TDD, debugging and review. Install per its README, at user level.                                                                                                                                                                                                 | user level                           | [mattpocock/skills](https://github.com/mattpocock/skills)     |
| Recommended: a browser agent for exploring a running app by hand, agent-browser by default; any works. Install and drive it per its own docs. Exploring finds a problem; a `pnpm e2e` flow tests the fix.                                                                                                                      | user level                           | [agent-browser](https://github.com/vercel-labs/agent-browser) |

## What counts as proof

There are three kinds of test, the same in every kyh repo:

- **Unit** (`pnpm test`, part of `pnpm verify`): plain `node --test` on the code itself, with no app running. CI runs it.
- **Smoke** (`pnpm smoke`): a plain Node script that calls the running app over HTTP, with no browser. CI runs it.
- **End-to-end** (`pnpm e2e`): Playwright drives the running app in a browser and saves screenshots. It is run by hand, never in CI.

Each answers a different question; a PR passes the ones its change reaches.

| Practice                                                                                                                                                                                                                                                       | Where                                               | Upstream                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `pnpm verify` passes before every push: the static CI gate. It builds nothing; CI builds the published packages and Vercel the web apps.                                                                                                                       | `package.json` `verify`, `.github/workflows/ci.yml` | [Turborepo: running tasks](https://turborepo.dev/docs/crafting-your-repository/running-tasks) |
| `pnpm smoke` passes against a running `apps/kyh`: the runtime CI gate, over HTTP with no browser.                                                                                                                                                              | `scripts/smoke.ts`, `.github/workflows/ci.yml`      | [Node.js: TypeScript](https://nodejs.org/api/typescript.html)                                 |
| A change a user can see in an app with flows is tested with `pnpm e2e <flow>`, and the PR cites `.evidence/<flow>/`. No flow covers it: add one. It is evidence, not a gate, so CI does not run it.                                                            | `scripts/e2e/`                                      | [Playwright Library](https://playwright.dev/docs/library)                                     |
| A flow drives an app on this machine only, and its browser reaches no other host: `result.json` lists what it blocked (the shared cursor rooms, analytics). An app with a flow needs no `.env`, database or hosted service, so a flow has no rows to clean up. | `scripts/e2e/run.ts`                                | [Playwright: network](https://playwright.dev/docs/network)                                    |
| An app with no flow is driven by hand, as the platform matrix says, and the PR says what was looked at. The CLI is proved by its tests, a mod's hooks by `test:mod`; how the terminal looks goes unchecked, and the PR says so.                                | `AGENTS.md` (Platform matrix)                       | [Claude Code: plugins](https://code.claude.com/docs/en/plugins)                               |
