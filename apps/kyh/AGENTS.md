# kyh (`apps/kyh`)

The main website, and the agent-facing surface. Rules and where things live;
how a feature behaves is in its code.

## Pages and the agent surface

- `src/lib/config.ts` is the one list of canonical routes. Add a page there and
  it appears in the sitemap, `llms.txt`, the homepage nav and the 404 links.
- `src/lib/` holds the pure builders behind `/markdown`, `/llms.txt`, the
  JSON-LD graph and the 404 body, each tested beside it.
- Every page shares one `og:video` and its poster as `og:image`: the
  showcase's opening, recorded per theme (`pnpm og:video kyh`), picked by
  `src/lib/todays-video.ts`. Next shallow-merges `metadata`, so a page that
  set only `openGraph` would drop the layout's image and video:
  `buildPageMetadata` builds the whole object for every page.
- `/` negotiates on `Accept` (`content-negotiation.ts`, `middleware.ts`):
  the HTML site, and Markdown only when `text/markdown` is asked for by name,
  as an agent does. A wildcard or no `Accept` gets HTML. Every negotiated
  response appends `Vary: Accept`; Next overwrites `Vary` on the prerendered `/` after middleware, so
  `next.config.ts` repeats Next's router keys plus `Accept` for that path.
- An unknown path hits `app/[...path]/route.ts`: a real 404 with a short body
  (HTML for browsers, Markdown otherwise), not Next's `not-found`, which would
  send a lost agent the whole app shell.

## Keeping in sync

`src/lib/data.ts` (projects, work history) and `src/lib/config.ts` (routes)
are the sources. Most surfaces read them, so editing a source is enough:
`/markdown`, `llms.txt`, the sitemap, JSON-LD, the homepage, `/showcase`.
The rest is by hand:

- **The CLI** (`apps/cli/src/data/content.ts`) keeps its own copy, since it
  ships to npm alone. Mirror every project and work change there: same order,
  titles, descriptions (emoji stripped) and urls. `src/lib/data.test.ts` fails
  until it matches. Release the CLI after (`release cli patch`).
- **A new project** also needs `colors`, picked from its favicon (most-used
  colors, main first; one grey for a black and white icon). Without them its
  building can't light up in its own colors. A bespoke building is optional
  (`LANDMARKS` in `city/draw-landmarks.ts`); otherwise it gets a generic one.
- **Prose that states facts** is checked by hand: the role and employers in
  `llms-txt.ts`, `page-content.ts` and the CLI's `heroText`, and the project
  names `llms-txt.ts` gives as examples.
- **A new page** goes in `siteRoutes`. Its `description` there is for nav and
  agents. The page's own metadata may differ (`/showcase` uses a tagline).

## Themes (`src/themes/`)

- `store.ts` owns the theme (no next-themes): the calendar's for today, unless
  the menu picked another (gone on reload), else the visitor's light or dark
  (localStorage `theme`, or the system's). `paint.ts` paints `data-theme`,
  `color-scheme`, the tint and `<meta name="theme-color">`; a test holds
  `barColor` to `global.css`. `script.ts` paints the same before first paint;
  a test holds it to the store day by day.
- One folder per theme. `index.ts` exports its `theme` (`Theme` in
  `theme.ts`, registry `THEMES`, in calendar order); `town.ts` exports its
  `town` (`Town` in `city/town-theme.ts`, registry `TOWNS`, keyed by theme so
  a missing one won't compile).
- Keep `town` out of `index.ts`: Turbopack keeps a module's imports whole, so
  the town's drawing code would ship on every page instead of only `/showcase`.
- A theme with something following the mouse has a `follower.tsx` (the
  drawing) beside its pure creature (`halloween/ghost.ts`,
  `thanksgiving/turkey.ts`, …), registry `FOLLOWERS` in `followers.ts`, keyed
  by theme (null for none, as the default theme has), each `lazy`: a page
  loads only the current theme's, and only once a pointer is on it
  (`follower/index.tsx`): a phone loads one on its first touch. A touch sets
  where it heads, a drag leads it, and it stays at the last spot once the
  finger lifts; a mouse leaving the page hides it. Only the home page shows
  one: leaving it shrinks the follower out, coming back pops it in, and a
  visit that never reaches `/` loads none. Never import a follower
  statically.
- `follower/` is the followers' kit: `creature.ts` (the contract: create, step,
  poke, pose), `stage.tsx` (runs one on the DOM a frame at a time, poses its
  `data-part`s, restacks its `data-layer`s nearest last, floats its speech
  bubble), `shaded.tsx` (a solid part drawn shaded), `walk.ts` (getting about on legs: the walker, strides, knees,
  swinging bits), `solid.ts` (followers in the round: parts as 3D solids seen
  from a little above, so they turn through every view; caps, depth, and the
  critically damped springs everything eases on), `emote.ts` (what it says,
  and its quiet between), `hatted.ts` (wearing the homepage hat: noticing it
  carried near, putting it on, its landing), `ink.ts`. Followers have no tests: judge them by eye.
- All but the ghost are in the round: a behavior module (springs
  for every part) beside a `*-pose.ts` that builds the parts in 3D and orders
  the layers. Draw a new follower that way.
- A follower stands about the ghost's size on screen. One drawn another size is
  scaled by the stage's `size` (its `SIZE`), its ink and shade dots kept to
  screen width by it, and its gait, hit box and stride in screen pixels.
- Adding a theme: its folder, plus a line in each registry. Adding an effect: a
  field on `Theme` or `Town`, a value in each theme, a read where it shows.
- No theme's days may run past December 31st: the calendar only looks in the
  day's own year. A test holds every theme to it.
- Theme art (`art.ts`, drawn by `piece.tsx`) is drawn in the showcase town's
  hand: flat faces in its palette tokens, ink outlines, the shaded side in the
  darker token with the shade dots. No gradients, gloss or drop shadows.
- The themes menu (`components/theme-bloom.tsx`, Base UI's Menu with it) is
  lazy: the dock fetches it once the toggle's hovered or pressed, and draws it
  from the first bloom. Never import it statically.
- The Lunar New Year fireworks (`sky.tsx`, `fireworks/`): `stage.ts` runs them
  on two canvases, loaded only with the theme. `show.ts` and `shells.ts` are the
  show itself, drawn from its clock with no state per star, so two windows can
  draw one sky. Pressing the matchbox opens `/match` (`src/lib/match-html.ts`),
  an empty page that hands itself to the page that opened it through
  `window.opener.takeMatch`; `match-window.ts` runs it from there, and
  `windows.ts` holds the geometry between the two. No match strikes, and no
  fuse catches, until the windows line up (`mooring.isMet`), unless the browser
  hides where they are. A match lights the fuse anywhere along it (`tail.ts`),
  and is held just under its head, so the fire is where the pointer is. On
  touch, with no second window, the fuse lights again on the page; a blocked
  popup says so.
- The homepage hat is pictured on the server (`themes/hat-pictures.ts` →
  `city/picture.ts`), so the page loads no town code.

## Showcase (`src/app/showcase/_components/city/`)

An isometric three.js town of the projects in `src/lib/data.ts`. Every
project gets a building: a bespoke one when its slug is in
`draw-landmarks.ts`, else a generic one.

- `plan.ts`: the island, roads and lots. Pure, tested.
- `sketch.ts`: faces and ink per view. `render.ts`: sketch → three.js.
- `town-views.ts`: one drawing per camera heading. It keeps the ones near the
  camera, draws the next ones a few ms a frame, and repaints only on change.
- `camera.ts`: view, zoom limits, pan, zoom, glide, key steering, rays.
- `flyover.ts`: the tour path and the camera carried along it.
- `pins.ts`: the favicon links floating over roofs.
- `controls.ts`: what's lit, when the flyover runs, tap vs drag vs pinch, the
  keys. Pure, tested.
- `engine.ts`: glue. Renderer, input, the loop, the API React calls.
- `world.ts` / `traffic.ts` / `visitors.ts`: cars and people stepped in fixed
  20Hz ticks with seeded randomness, so every browser stepping the same
  snapshot gets the same town. Pure, tested. `life.ts` draws them; `net.ts`
  shares them on the vibedgames party server (`src/lib/party.ts`).
- **Bump `TOWN_VERSION` whenever stepping or packing changes.** Rooms are
  named by it, and old and new pages in one room desync.
- The town is grey; theme colors and hover tints come from a `Scheme`
  (`palette.ts`, `schemeOf` in `town-theme.ts`).
- Dev: `window.city.look(x, z, zoom)` moves the camera, `window.city.debug()`
  reports the town. Headless Chromium needs
  `--use-angle=swiftshader,--enable-unsafe-swiftshader` for WebGL.

## Multiplayer

- The rest of the site shares one room, `kyh-site`: `src/lib/site-room.ts` is
  the store (no React), `components/multiplayer/provider.tsx` exposes hooks.
  Host-side features are a fixed slice table, since the host may be on any
  page.
- `components/multiplayer/cursors.tsx` skips `/showcase`, which draws its own.
- `src/lib/chat.ts` holds the chat rules for both rooms. The visitor's own
  pointer lives in `src/lib/pointer.ts`.
- The homepage grid order is shared (`useSharedOrder`, `shared-order.ts`,
  pure, tested). `side-quests-grid.tsx` is the one place grids meet the room.

## Easter eggs (`src/easter-eggs/`)

`store.ts` lists them and keeps finds in memory only. A find is one
`discoverEgg(id)` where it hides (grep for it). A touch-only device skips the
chat egg (`huntedEggs`). Finding them all turns the visitor's color `gold`.
