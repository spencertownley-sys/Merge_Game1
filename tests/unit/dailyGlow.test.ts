// Daily Glow (daily/dailyGlow.ts): one shared seed per local date, a land per day, and a
// gentle days-played count kept from the saved runs.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  dailyLand,
  dailySeed,
  dayNumber,
  localDayKey,
  msUntilNextDay,
} from '../../src/daily/dailyGlow';
import { LANDS } from '../../src/journey/lands';
import { resetDBForTests } from '../../src/persistence/db';
import { runRepository } from '../../src/persistence/RunRepository';

const keyFor = (n: number) => {
  const d = new Date(2026, 0, 1 + n);
  return localDayKey(d);
};

describe('Daily Glow calendar', () => {
  it('names the local date as YYYY-MM-DD and counts days from the epoch', () => {
    expect(localDayKey(new Date(2026, 11, 30, 23, 59))).toBe('2026-12-30');
    expect(localDayKey(new Date(2027, 0, 5, 0, 1))).toBe('2027-01-05');
    expect(dayNumber('2026-01-01')).toBe(0);
    expect(dayNumber('2026-12-31')).toBe(364);
    expect(dayNumber('2027-01-01')).toBe(365);
  });

  it('gives every date its own seed, the same for everyone, as an unsigned 32-bit number', () => {
    expect(dailySeed('2026-12-30')).toBe(dailySeed('2026-12-30'));
    const seeds = new Set<number>();
    for (let n = 0; n < 730; n++) {
      const s = dailySeed(keyFor(n));
      expect(Number.isInteger(s) && s >= 0 && s <= 0xffffffff).toBe(true);
      seeds.add(s);
    }
    expect(seeds.size).toBe(730);
  });

  it('visits every land once in each run of 13 days', () => {
    const lands = new Set(
      Array.from({ length: LANDS.length }, (_, n) => dailyLand(keyFor(n + 40))),
    );
    expect(lands.size).toBe(LANDS.length);
  });

  it('knows how long until the next glow', () => {
    expect(msUntilNextDay(new Date(2026, 11, 30, 23, 0, 0))).toBe(60 * 60 * 1000);
  });
});

describe('Daily Glow stats', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
    resetDBForTests();
  });

  it("keep each day's best and count the days played, ignoring other modes", async () => {
    const run = (levelId: number, score: number) =>
      runRepository.saveRun({ mode: 'daily', levelId, seed: 1, score, topTier: 3, mergeLog: [] });
    await run(363, 120);
    await run(364, 80);
    await run(364, 210);
    await runRepository.saveRun({ mode: 'classic', seed: 2, score: 999, topTier: 5, mergeLog: [] });
    expect(await runRepository.getDailyStats(364)).toEqual({
      todayBest: 210,
      todayRuns: 2,
      daysPlayed: 2,
    });
    expect(await runRepository.getDailyStats(365)).toEqual({
      todayBest: 0,
      todayRuns: 0,
      daysPlayed: 2,
    });
    // a day's best is also what the game screen loads as the run's "best"
    expect(await runRepository.getBestScore('daily', 364)).toBe(210);
  });
});
