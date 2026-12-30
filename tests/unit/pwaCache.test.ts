import { globSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HASHED_BUILD_FILE, PRECACHE_GLOBS } from '../../src/config/pwaCache';
import { TIERS } from '../../src/config/tiers';
import { LANDS } from '../../src/journey/lands';
import { LEVELS } from '../../src/journey/levels';
import {
  FINALE_STORY,
  INTRO_PANELS,
  LAND_STORIES,
  STARLIGHT_STORY,
} from '../../src/journey/stories';
import { landBackdropUrl, landFrameUrl, moteArtUrl, wickUrl } from '../../src/render/assetUrls';

const publicDir = join(__dirname, '../../public');
const art = (dir: string): string[] =>
  globSync(`assets/${dir}/*`, { cwd: publicDir }).map((f) => f.replace(/\\/g, '/'));
/** The painted art files (under public/) that the precache globs pick up. */
const precachedArt = (): string[] =>
  globSync(
    PRECACHE_GLOBS.filter((g) => g.startsWith('assets/')),
    { cwd: publicDir },
  )
    .map((f) => f.replace(/\\/g, '/'))
    .sort();
/** Every painted picture the game can load, as a path relative to the base URL. */
const artTheGameLoads = (): string[] => {
  const strip = (url: string) => url.replace(/^\//, '');
  const urls = new Set<string>([
    ...TIERS.map((t) => moteArtUrl(t.tier)),
    ...LANDS.map((l) => landBackdropUrl(l.id)),
    ...LEVELS.map((l) => landFrameUrl(l.land)),
    ...INTRO_PANELS.map((p) => p.image),
    ...Object.values(LAND_STORIES).flatMap((s) => s!.panels.map((p) => p.image)),
    ...FINALE_STORY.panels.map((p) => p.image),
    ...STARLIGHT_STORY.panels.map((p) => p.image),
    wickUrl(),
  ]);
  return [...urls].map(strip).sort();
};

describe('service worker caching', () => {
  it('precaches every picture the game draws, so the whole game plays offline after the first visit', () => {
    expect(precachedArt()).toEqual(artTheGameLoads());
  });

  it('precaches the app shell and the favicon but not the install-only icons', () => {
    expect(PRECACHE_GLOBS).toContain('**/*.{js,css,html,svg,wasm,woff2}');
    expect(PRECACHE_GLOBS).toContain('favicon.png');
    expect(PRECACHE_GLOBS.some((g) => g.includes('icons') || g.includes('png}'))).toBe(false);
  });

  it('treats only content-hashed build files as safe to cache by URL alone', () => {
    for (const f of [
      'assets/index-x3zUjtqA.js',
      'assets/init-DnhS3Yu-.js',
      'assets/physics.worker-DQbPVzIt.js',
      'assets/defaultFilter.vert-fvQgl32-.js',
      'assets/index-CnelyS-e.css',
    ])
      expect(f).toMatch(HASHED_BUILD_FILE);
    // the painted art in public/assets/<dir>/ keeps its name between edits
    for (const f of [...art('motes'), ...art('lands'), ...art('frames'), ...art('story')])
      expect(f).not.toMatch(HASHED_BUILD_FILE);
    expect('index.html').not.toMatch(HASHED_BUILD_FILE);
    expect('favicon.png').not.toMatch(HASHED_BUILD_FILE);
  });
});
