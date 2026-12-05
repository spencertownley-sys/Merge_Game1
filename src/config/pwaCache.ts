// What the service worker caches, and how (used by vite.config.ts; unit-tested in
// tests/unit/pwaCache.test.ts). Paths are relative to the build output / base URL.

// No imports: vite.config.ts loads this file under Node module resolution. Classic mode plays in
// render/palette.ts DEFAULT_LAND; tests/unit/pwaCache.test.ts keeps the two in step.
const CLASSIC_LAND = 'sunmeadow-hollow';

/** Precached on install: the app shell (all code, styles, the page, the favicon), the art
 *  Classic mode draws (the motes and the default land's backdrop and frame) and the opening
 *  story a new player sees first, so after the first visit the game opens, plays Classic and
 *  starts the Journey offline. The install-only icons are left to the browser; the other lands'
 *  art is cached the first time it is shown (JOURNEY_ART_PATTERN). */
export const PRECACHE_GLOBS: string[] = [
  '**/*.{js,css,html,svg,wasm,woff2}',
  'favicon.png',
  'assets/motes/*.webp',
  `assets/lands/${CLASSIC_LAND}.webp`,
  `assets/frames/${CLASSIC_LAND}.webp`,
  'assets/story/intro-*.webp',
  'assets/story/wick.webp',
];

/** Only Vite's content-hashed build files (assets/<name>-<8-char hash>.<ext>) may be cached by
 *  URL alone. The painted art in public/assets/<dir>/ keeps its file name between edits, so it
 *  must carry a revision or an updated picture would never reach installed players. */
export const HASHED_BUILD_FILE = /^assets\/[^/]+-[\w-]{8}\.\w+$/;

/** Land backdrops, frames and story panels: cached the first time they load, served from the
 *  cache afterwards (offline included) and refreshed in the background. */
export const JOURNEY_ART_PATTERN = /\/assets\/(?:lands|frames|story)\/[^/?#]+\.webp(?:[?#].*)?$/;

export const JOURNEY_ART_CACHE = 'journey-art';
