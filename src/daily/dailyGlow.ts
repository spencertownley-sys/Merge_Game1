// Daily Glow (JOURNEY_PLAN.md player journey §4): one Classic-style run a day from a seed made
// from the date, so everyone playing on the same date drops the same motes in the same order.
// Local only: no network, no leaderboard. It counts the days you have played, never a streak you
// can lose. The date only chooses the seed; the run itself stays fully deterministic.

import { LANDS } from '../journey/lands';
import type { LandId } from '../types';

/** The player's local calendar date, as YYYY-MM-DD. */
export function localDayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Day 0 of the Daily Glow calendar. */
const EPOCH_UTC = Date.UTC(2026, 0, 1);

/** Whole days from the Daily Glow epoch to `key`; runs are stored under this number. */
export function dayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return Math.round((Date.UTC(y, m - 1, d) - EPOCH_UTC) / DAY_MS);
}

/** The day's seed: FNV-1a over a fixed prefix and the date, so it is the same everywhere. */
export function dailySeed(key: string): number {
  let h = 0x811c9dc5;
  for (const ch of `daily-glow:${key}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Each day glows over a different land, in story order, so the backdrop changes daily. */
export function dailyLand(key: string): LandId {
  const n = LANDS.length;
  return LANDS[((dayNumber(key) % n) + n) % n]!.id;
}

/** Milliseconds until local midnight, when the next Daily Glow begins. */
export function msUntilNextDay(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

/** "Wed, Dec 30" for the day a key names (in the player's locale). */
export function dayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
