import { siteConfig } from "#/lib/config.ts";

/** The match window's size, inside its frame. */
export const MATCH_WINDOW = { height: 190, width: 300 } as const;

/**
 * The little window that opens beside the page to light its fireworks from the
 * other side (`src/themes/fireworks/match-window.ts`). It has nothing in it but
 * a canvas and a button: the page that opened it draws in it and runs it, so
 * that the two are one scene. Opened any other way, it goes to the homepage.
 */
export const buildMatchHtml = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Take a match.</title>
<meta name="robots" content="noindex">
<meta name="description" content="A match for the fireworks on ${siteConfig.siteName}.">
<link rel="icon" href="/favicon/favicon.svg" type="image/svg+xml">
<style>
html { --deep: var(--colors-gray1000, #0a0302); color-scheme: dark; height: 100%; background-color: var(--deep); background-image: linear-gradient(to top, color-mix(in srgb, var(--deep) 94%, transparent) 36px, transparent 80px), radial-gradient(var(--night-w, 150%) var(--night-h, 150%) at var(--night-x, 0%) var(--night-y, 20%), var(--deep) 20%, var(--colors-gray900, #2a0505)); }
body { height: 100%; margin: 0; overflow: hidden; position: relative; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
button { position: absolute; width: 74px; height: 78px; padding: 0; border: 0; border-radius: 8px; background: none; cursor: grab; touch-action: none; }
button:focus-visible { outline: 1.5px solid #ffc94a; outline-offset: -2px; }
body[data-holding], body[data-holding] button { cursor: grabbing; }
p { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
</head>
<body>
<canvas aria-hidden="true"></canvas>
<button type="button" aria-label="Strike a match and light the fuse"></button>
<p role="status"></p>
<script>
let lit = false;
try { if (window.opener?.takeMatch) { window.opener.takeMatch(window); lit = true; } } catch {}
if (!lit) location.replace("/");
</script>
</body>
</html>
`;
