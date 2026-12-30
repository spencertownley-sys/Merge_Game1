// Starlight remixes (journey/remixes.ts): the post-game replays every Journey level with its
// land's twist, keeps separate progress, and opens only once the Journey is complete.
import { describe, expect, it } from 'vitest';
import { PHYSICS } from '../../src/config/physics';
import { REMIX_ID_OFFSET, REMIX_NARROW_INSET_PX } from '../../src/config/remix';
import { tierRadiusPx } from '../../src/config/tiers';
import { LANDS } from '../../src/journey/lands';
import { LEVELS } from '../../src/journey/levels';
import {
  LAND_TWISTS,
  REMIX_LEVELS,
  anyLevelById,
  isRemixUnlocked,
  levelNumberLabel,
  remixLevel,
} from '../../src/journey/remixes';
import { dropRange } from '../../src/engine/walls';
import type { LevelProgress } from '../../src/types';

const done = (ids: number[]): Record<number, LevelProgress> =>
  Object.fromEntries(ids.map((id) => [id, { stars: 1, bestScore: 1 }]));
const journeyDone = done(LEVELS.map((l) => l.id));

describe('Starlight remixes', () => {
  it('remix every Journey level once, numbered in the same order, each with its land twist', () => {
    expect(REMIX_LEVELS).toHaveLength(LEVELS.length);
    REMIX_LEVELS.forEach((r, i) => {
      const base = LEVELS[i]!;
      expect(r.id).toBe(base.id + REMIX_ID_OFFSET);
      expect(r.remix).toEqual({ of: base.id, twist: LAND_TWISTS[base.land] });
      expect(r.seed).not.toBe(base.seed);
      expect(r.goals).toEqual(base.goals);
    });
    for (const land of LANDS) expect(LAND_TWISTS[land.id]).toBeDefined();
  });

  it('apply each twist: fog hides the preview, a gale strengthens wind, narrow adds side glass', () => {
    const base = LEVELS[0]!;
    expect(remixLevel(base, 'fog').previewCount).toBe(0);
    expect(remixLevel(base, 'gale').hazards?.wind).toBeDefined();
    const windy = LEVELS.find((l) => l.hazards?.wind)!;
    expect(remixLevel(windy, 'gale').hazards!.wind!.force).toBeGreaterThan(
      windy.hazards!.wind!.force,
    );
    const narrow = remixLevel(base, 'narrow');
    expect(dropRange(10, narrow.walls)).toEqual([
      REMIX_NARROW_INSET_PX + 10,
      PHYSICS.boardWidthPx - REMIX_NARROW_INSET_PX - 10,
    ]);
    // the Journey level itself is left untouched
    expect(base.previewCount).not.toBe(0);
    expect(base.walls).toBeUndefined();
  });

  it('keep squeezed obstacles inside a narrowed box, clear of the glass and of each other', () => {
    const inset = REMIX_NARROW_INSET_PX;
    for (const r of REMIX_LEVELS.filter((l) => l.remix!.twist === 'narrow')) {
      const obs = r.obstacles ?? [];
      const rad = (o: (typeof obs)[number]) =>
        o.type === 'rock' ? PHYSICS.rockRadiusPx : tierRadiusPx(o.tier);
      for (const o of obs) {
        expect(o.x - rad(o), r.name).toBeGreaterThanOrEqual(inset);
        expect(o.x + rad(o), r.name).toBeLessThanOrEqual(PHYSICS.boardWidthPx - inset);
      }
      for (let i = 0; i < obs.length; i++)
        for (let j = i + 1; j < obs.length; j++)
          expect(
            Math.hypot(obs[i]!.x - obs[j]!.x, obs[i]!.y - obs[j]!.y),
            `${r.name} obstacles ${i} and ${j}`,
          ).toBeGreaterThanOrEqual(rad(obs[i]!) + rad(obs[j]!));
    }
  });

  it('stay locked until the Journey is complete, then open land by land in order', () => {
    const first = REMIX_LEVELS[0]!;
    expect(isRemixUnlocked(first, {})).toBe(false);
    expect(isRemixUnlocked(first, journeyDone)).toBe(true);
    const second = REMIX_LEVELS[1]!;
    expect(second.land).toBe(first.land);
    expect(isRemixUnlocked(second, journeyDone)).toBe(false);
    expect(isRemixUnlocked(second, { ...journeyDone, ...done([first.id]) })).toBe(true);
    // each land's first remix opens without the previous land's
    const otherLandFirst = REMIX_LEVELS.find((l) => l.land !== first.land)!;
    expect(isRemixUnlocked(otherLandFirst, journeyDone)).toBe(true);
  });

  it('are found by id alongside Journey levels and labelled with a star', () => {
    expect(anyLevelById(1)?.name).toBe(LEVELS[0]!.name);
    expect(anyLevelById(REMIX_ID_OFFSET + 1)?.remix?.of).toBe(1);
    expect(levelNumberLabel(LEVELS[0]!)).toBe('1');
    expect(levelNumberLabel(REMIX_LEVELS[0]!)).toBe('✦1');
  });
});
