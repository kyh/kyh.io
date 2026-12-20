# kyh.io

Personal monorepo. Uses pnpm workspaces + Turborepo.

[kyh.io](https://www.kyh.io)

## Apps

| App                             | Description                             | Stack                        |
| ------------------------------- | --------------------------------------- | ---------------------------- |
| [kyh](apps/kyh)                 | Personal website                        | Next.js, Matter.js           |
| [kwadrants](apps/kwadrants)     | 2x2 matrix canvas editor                | React, Konva, Vite           |
| [policingice](apps/policingice) | Crowdsourced ICE incident documentation | Next.js, Drizzle, Turso      |
| [stonksville](apps/stonksville) | Trading chart game                      | Next.js, Canvas              |
| [boobounty](apps/boobounty)     | Honeypot pentesting for AI companies    | Next.js, three.js            |
| [tc](apps/tc)                   | Total compensation calculator           | React, Visx, Vite            |
| [covid-19](apps/covid-19)       | COVID-19 tracking dashboard             | React, D3, Vite              |
| [vis-ml](apps/vis-ml)           | Interactive ML visualizations           | React, TypeScript, SVG, Vite |
| [cli](apps/cli)                 | Personal CLI tool                       | React, Ink                   |

## Packages

| Package                           | Description                                   |
| --------------------------------- | --------------------------------------------- |
| [typescript](packages/typescript) | Shared TypeScript config (`@kyh/tsconfig`)    |
| [skills](packages/skills)         | Agent skills, agents & config (`@kyh/skills`) |

## Development

```bash
pnpm i            # install dependencies
pnpm dev:<app>    # dev server for specific app (e.g. pnpm dev:kyh)
pnpm build        # build all
pnpm lint         # lint all
pnpm typecheck    # typecheck all
```

## Deployment

Apps auto-deploy via Vercel on push to `main`.

## Releasing

npm packages (`kyh`, `@kyh/skills`, `@kyh/tsconfig`) publish from CI only, over npm trusted publishing: no token, provenance attached. Never `npm publish` from a machine. The `release` skill (`.claude/skills/release/SKILL.md`) runs these steps:

1. Bump `version` and the package's `CHANGELOG.md` in a PR, and merge it to `main`.
2. Tag that commit `<npm name>@<version>` and push the tag. Push **one tag per `git push`**: GitHub starts no run when more than three tags arrive at once.
3. `.github/workflows/publish.yml` checks the tag matches `package.json` on `main`, builds and publishes. A version already on npm is skipped, so a failed run can be re-run.
4. Check `npm view <name> dist-tags` shows the new version.

`kyh` builds natively on a macOS runner, checks the darwin-arm64 binary draws a frame, and publishes its five `@kyh/cli-<platform>` packages first; see [apps/cli/README.md](apps/cli/README.md).

Each package trusts `kyh/kyh.io`'s `publish.yml`. A trust config no publish has used expires, and a run then fails with `ENEEDAUTH`. Re-create it (the package owner, with 2FA) and re-run the failed run:

```sh
npx -y npm@latest trust github <name> --repo kyh/kyh.io --file publish.yml --allow-publish -y
```
