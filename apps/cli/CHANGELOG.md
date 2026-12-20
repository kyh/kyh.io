# kyh

## 0.5.1 — 2026-12-20

- fix: launching in a terminal under 96 columns crashed the native build

## 0.5.0 — 2026-12-20

- Rebuilt on tui instead of Ink + React
- Native binaries again, compiled with scriptc: `@kyh/cli-{darwin-arm64,darwin-x64,linux-arm64,linux-x64,win32-x64}`, picked by npm; linux builds are static musl, so the `-musl` packages are gone. Launcher falls back to the JS build (Node ≥ 24)

## 0.4.1 — 2026-10-29

- projects: add Commuting Clawders and IdleBiz

## 0.4.0 — 2026-10-10

- Rebuilt on Ink + Node: one pure-JS package (Node ≥ 22), no Bun, no compiled binaries, no `@kyh/cli-*` platform packages
- Gyroscope spins on its own; Ink has no mouse input, so drag-to-spin is gone

## 0.3.0 — 2026-10-10

- musl builds for Alpine (`@kyh/cli-linux-{x64,arm64}-musl`); Linux builds resolve again on a clean install
- contact email kai@kyh.io, pin www canonical
- header shows the installed version instead of a hard-coded 0.2.0

## 0.2.0 — 2026-07-07

- Ship as standalone bun-compiled binaries — Node-only install, no Bun/FFI needed (`@kyh/cli-<os>-<arch>` platform packages + launcher shim)
- Redesign as sci-fi terminal dashboard: identity/status/directory HUD panels
- Interactive dithered icosahedron (braille subpixels, Bayer dithering, drag to spin)
- Sync project data with kyh.io; subtitle → Design Engineer
- Adaptive layout across terminal sizes; full bio untruncated

## 0.1.2

### Patch Changes

- update

## 0.1.1

### Patch Changes

- rsize

## 0.1.0

### Minor Changes

- f86a9cb: update packages

## 0.0.1

### Patch Changes

- update
