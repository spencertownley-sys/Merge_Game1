// Starlight remixes (JOURNEY_PLAN.md player journey §7): the post-game replays every land with
// one twist. The numbers that shape each twist live here; journey/remixes.ts applies them.

/** Remix level ids are the Journey level's id plus this, so their progress is kept apart. */
export const REMIX_ID_OFFSET = 1000;

/** Remixes play a different drop sequence from the level they replay. */
export const REMIX_SEED_OFFSET = 5000;

/** "Narrow": a glass block this wide stands against each side wall, full height, and the
 *  level's obstacles are squeezed in to match. */
export const REMIX_NARROW_INSET_PX = 36;

/** "Gale": a level with wind gets stronger, more frequent gusts; a level without gets these. */
export const REMIX_GALE = {
  forceMultiplier: 1.6,
  everySecDelta: -1,
  minEverySec: 4,
  added: { everySec: 6, durationSec: 2.5, force: 9 },
} as const;
