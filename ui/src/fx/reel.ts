// What the slot-machine reel shows: a long strip of hats that runs past the
// marker and stops on the one the crate held. The fillers are rolled the way
// a crate rolls, so the reel looks like the real odds: mostly Common, a
// flash of something rare now and then.

import { type Hat, hatsOfTier, rollHat } from '../hats/catalogue';
import { rollVariant, type Variant } from '../hats/variants';

export interface ReelTile {
  readonly hat: Hat;
  readonly variant: Variant;
}

/** How many tiles the reel holds, and where the prize sits on it. */
export const REEL_LENGTH = 52;
export const PRIZE_AT = 44;

/** The chance of a teasing near miss: a Legendary or Mythic one tile past the prize. */
export const NEAR_MISS = 0.3;

/**
 * Builds the strip with the prize at `PRIZE_AT`. `random` returns [0, 1), as
 * Math.random does, so a test can fix it.
 */
export const buildReel = (
  prize: ReelTile,
  random: () => number = Math.random,
): readonly ReelTile[] => {
  const tiles: ReelTile[] = [];
  for (let i = 0; i < REEL_LENGTH; i += 1) {
    if (i === PRIZE_AT) {
      tiles.push(prize);
      continue;
    }
    tiles.push({ hat: rollHat(random), variant: rollVariant(random) });
  }
  if (random() < NEAR_MISS) {
    const pool =
      random() < 0.15 ? hatsOfTier('mythic') : hatsOfTier('legendary');
    const tease = pool[Math.floor(random() * pool.length)];
    if (tease !== undefined && tease.id !== prize.hat.id) {
      tiles[PRIZE_AT + 1] = { hat: tease, variant: 'normal' };
    }
  }
  return tiles;
};
