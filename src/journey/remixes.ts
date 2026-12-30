// Starlight remixes (JOURNEY_PLAN.md player journey §7, "After the story"): once the Journey is
// finished, every land can be replayed with one twist. A remix reuses its Journey level's goals,
// obstacles and budgets with the twist applied, plays its own drop sequence, and keeps its own
// stars (ids from REMIX_ID_OFFSET up). Within a land they unlock in order; each land's first
// remix is open as soon as the Journey is done.

import {
  REMIX_GALE,
  REMIX_ID_OFFSET,
  REMIX_NARROW_INSET_PX,
  REMIX_SEED_OFFSET,
} from '../config/remix';
import { PHYSICS } from '../config/physics';
import { LEVELS } from './levels';
import type { LandId, LevelDef, LevelProgress, RemixTwist, StarRule } from '../types';

export interface TwistInfo {
  label: string;
  icon: string;
  /** Shown as the remix's flavour line, before the level's own. */
  line: string;
}

export const TWISTS: Record<RemixTwist, TwistInfo> = {
  fog: {
    label: 'Fog',
    icon: '🌫',
    line: 'Starlight fog: you will not see which mote comes next.',
  },
  narrow: {
    label: 'Narrow',
    icon: '▯',
    line: 'Starlight glass narrows the box from both sides.',
  },
  gale: { label: 'Gale', icon: '🌬', line: 'A starlight gale: stronger gusts, more often.' },
};

/** One twist per land, chosen so it never collides with what the land already does (no narrow
 *  box where a level has walls or big fragments, no fog where it is already foggy). */
export const LAND_TWISTS: Record<LandId, RemixTwist> = {
  'sunmeadow-hollow': 'fog',
  'driftmoor-cove': 'gale',
  whisperwood: 'narrow',
  'thistledown-hills': 'gale',
  'copperleaf-orchard': 'fog',
  'mistvale-marsh': 'narrow',
  emberpeak: 'gale',
  'cloudspire-isles': 'fog',
  'frostglass-tundra': 'gale',
  'neonoko-city': 'narrow',
  'starlit-harbor': 'fog',
  'sunreach-spire': 'gale',
  'skylight-sanctuary': 'fog',
};

/** Per remix (by Journey level id): budgets stretched where the twist made a boss much
 *  harder than its Journey version. Tuned 2026-12-30 with the simulated player over 40
 *  attempts each; with these, no remix passes below ~45%. */
export const REMIX_BUDGET_SCALE: Partial<Record<number, number>> = {
  28: 1.15, // The Frozen Heart in a gale
  31: 1.15, // Lantern Parade in a narrow box
  41: 1.05, // The Skylight in fog
};

function scaleRule(rule: StarRule, k: number): StarRule {
  return {
    ...rule,
    dropsRemainingAtLeast:
      rule.dropsRemainingAtLeast === undefined
        ? undefined
        : Math.ceil(rule.dropsRemainingAtLeast * k),
    secondsRemainingAtLeast:
      rule.secondsRemainingAtLeast === undefined
        ? undefined
        : Math.ceil(rule.secondsRemainingAtLeast * k),
  };
}

/** A Journey level with a twist applied. Pure: the Journey level is left untouched. */
export function remixLevel(level: LevelDef, twist: RemixTwist, budgetScale = 1): LevelDef {
  const k = budgetScale;
  const out: LevelDef = {
    ...level,
    id: level.id + REMIX_ID_OFFSET,
    seed: level.seed + REMIX_SEED_OFFSET,
    remix: { of: level.id, twist },
    dropLimit: level.dropLimit === undefined ? undefined : Math.round(level.dropLimit * k),
    timeLimitSec: level.timeLimitSec === undefined ? undefined : Math.round(level.timeLimitSec * k),
    stars: { two: scaleRule(level.stars.two, k), three: scaleRule(level.stars.three, k) },
    flavor: [TWISTS[twist].line, level.flavor].filter(Boolean).join(' '),
  };
  if (twist === 'fog') out.previewCount = 0;
  if (twist === 'gale') {
    const w = level.hazards?.wind;
    out.hazards = {
      ...level.hazards,
      wind: w
        ? {
            everySec: Math.max(REMIX_GALE.minEverySec, w.everySec + REMIX_GALE.everySecDelta),
            durationSec: w.durationSec,
            force: w.force * REMIX_GALE.forceMultiplier,
          }
        : { ...REMIX_GALE.added },
    };
  }
  if (twist === 'narrow') {
    const inset = REMIX_NARROW_INSET_PX;
    const W = PHYSICS.boardWidthPx;
    const H = PHYSICS.boardHeightPx;
    const squeeze = (x: number) => inset + (x * (W - 2 * inset)) / W;
    out.walls = [
      ...(level.walls ?? []),
      { x: 0, y: 0, width: inset, height: H },
      { x: W - inset, y: 0, width: inset, height: H },
    ];
    out.obstacles = level.obstacles?.map((o) => ({ ...o, x: squeeze(o.x) }));
  }
  return out;
}

export const REMIX_LEVELS: readonly LevelDef[] = LEVELS.map((l) =>
  remixLevel(l, LAND_TWISTS[l.land], REMIX_BUDGET_SCALE[l.id] ?? 1),
);

export function remixLevelsForLand(land: LandId): LevelDef[] {
  return REMIX_LEVELS.filter((l) => l.land === land);
}

/** Any playable level, Journey or remix, by id. */
export function anyLevelById(id: number): LevelDef | undefined {
  return LEVELS.find((l) => l.id === id) ?? REMIX_LEVELS.find((l) => l.id === id);
}

/** The Journey is complete once its last level has a star: that opens the Starlight remixes. */
export function isJourneyComplete(progress: Record<number, LevelProgress>): boolean {
  const last = LEVELS[LEVELS.length - 1]!;
  return (progress[last.id]?.stars ?? 0) >= 1;
}

/** Each land's first remix opens with the post-game; the rest follow in order within the land. */
export function isRemixUnlocked(level: LevelDef, progress: Record<number, LevelProgress>): boolean {
  if (!isJourneyComplete(progress)) return false;
  const inLand = remixLevelsForLand(level.land);
  const i = inLand.findIndex((l) => l.id === level.id);
  if (i <= 0) return true;
  return (progress[inLand[i - 1]!.id]?.stars ?? 0) >= 1;
}

/** The number shown for a level: its Journey number, or ✦ and that number for a remix. */
export function levelNumberLabel(level: LevelDef): string {
  return level.remix ? `✦${level.remix.of}` : String(level.id);
}
