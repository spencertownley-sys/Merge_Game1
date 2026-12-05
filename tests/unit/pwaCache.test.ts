import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HASHED_BUILD_FILE, JOURNEY_ART_PATTERN, PRECACHE_GLOBS } from '../../src/config/pwaCache';
import { DEFAULT_LAND } from '../../src/render/palette';
import { landBackdropUrl, landFrameUrl, moteArtUrl } from '../../src/render/assetUrls';

const publicDir = join(__dirname, '../../public');
const art = (dir: string): string[] =>
  readdirSync(join(publicDir, 'assets', dir)).map((f) => `assets/${dir}/${f}`);

describe('service worker caching', () => {
  it('precaches the art Classic mode and the opening story draw, so both work offline', () => {
    expect(PRECACHE_GLOBS).toContain('assets/motes/*.webp');
    expect(PRECACHE_GLOBS).toContain(`assets/lands/${DEFAULT_LAND}.webp`);
    expect(PRECACHE_GLOBS).toContain(`assets/frames/${DEFAULT_LAND}.webp`);
    expect(PRECACHE_GLOBS).toContain('favicon.png');
    expect(PRECACHE_GLOBS).toContain('assets/story/intro-*.webp');
  });

  it('does not precache every painted picture up front', () => {
    expect(PRECACHE_GLOBS.some((g) => /webp/.test(g) && g.includes('**'))).toBe(false);
    // only the opening story; each land's arrival story waits until it is shown
    const story = PRECACHE_GLOBS.filter((g) => g.startsWith('assets/story'));
    expect(story).toEqual(['assets/story/intro-*.webp', 'assets/story/wick.webp']);
    expect(PRECACHE_GLOBS.filter((g) => g.startsWith('assets/lands'))).toHaveLength(1);
    expect(PRECACHE_GLOBS.filter((g) => g.startsWith('assets/frames'))).toHaveLength(1);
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

  it('caches every land backdrop, frame and story panel on first view', () => {
    for (const f of [...art('lands'), ...art('frames'), ...art('story')]) {
      expect(`https://example.test/Merge_Game1/${f}`).toMatch(JOURNEY_ART_PATTERN);
      expect(`https://example.test/${f}?v=2`).toMatch(JOURNEY_ART_PATTERN);
    }
    expect(landBackdropUrl('whisperwood')).toMatch(JOURNEY_ART_PATTERN);
    expect(landFrameUrl('whisperwood')).toMatch(JOURNEY_ART_PATTERN);
  });

  it('leaves the precached motes and the code to the precache', () => {
    expect(moteArtUrl(3)).not.toMatch(JOURNEY_ART_PATTERN);
    expect('https://example.test/assets/index-x3zUjtqA.js').not.toMatch(JOURNEY_ART_PATTERN);
    expect('https://example.test/assets/lands-D8pDN3yv.js').not.toMatch(JOURNEY_ART_PATTERN);
  });
});
