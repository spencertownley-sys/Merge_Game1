// What the service worker precaches (used by vite.config.ts; unit-tested in
// tests/unit/pwaCache.test.ts). Paths are relative to the build output / base URL.

// No imports: vite.config.ts loads this file under Node module resolution.
// tests/unit/pwaCache.test.ts checks these lists against the art the game actually loads.

/** Lands that have Journey levels (journey/levels), so their frame is drawn around the board. */
const LANDS_WITH_LEVELS = [
  'sunmeadow-hollow',
  'driftmoor-cove',
  'whisperwood',
  'thistledown-hills',
  'copperleaf-orchard',
  'mistvale-marsh',
  'emberpeak',
  'cloudspire-isles',
  'frostglass-tundra',
  'neonoko-city',
  'starlit-harbor',
  'sunreach-spire',
  'skylight-sanctuary',
];

/** Precached on install, so after the first visit the whole game plays offline (CLAUDE.md
 *  Step 10): the app shell (all code, styles, the page, the favicon) and every picture the game
 *  draws: the motes, every land's backdrop (the Journey map shows them all), the frame of every
 *  land that has levels (all thirteen now), and every story panel, the finale's included. Left
 *  out: the install icons, which the browser fetches itself when installing. */
export const PRECACHE_GLOBS: string[] = [
  '**/*.{js,css,html,svg,wasm,woff2}',
  'favicon.png',
  'assets/motes/*.webp',
  'assets/lands/*.webp',
  `assets/frames/{${LANDS_WITH_LEVELS.join(',')}}.webp`,
  'assets/story/*.webp',
];

/** Only Vite's content-hashed build files (assets/<name>-<8-char hash>.<ext>) may be cached by
 *  URL alone. The painted art in public/assets/<dir>/ keeps its file name between edits, so it
 *  must carry a revision or an updated picture would never reach installed players. */
export const HASHED_BUILD_FILE = /^assets\/[^/]+-[\w-]{8}\.\w+$/;
