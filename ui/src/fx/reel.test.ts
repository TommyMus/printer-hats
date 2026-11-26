import { describe, expect, it } from 'vitest';

import { hatById } from '../hats/catalogue';
import { buildReel, PRIZE_AT, REEL_LENGTH } from './reel';

const prize = { hat: hatById('crown-gold')!, variant: 'foil' as const };

describe('the reel', () => {
  it('holds the prize at its place, on a full-length strip', () => {
    const reel = buildReel(prize);
    expect(reel).toHaveLength(REEL_LENGTH);
    expect(reel[PRIZE_AT]).toEqual(prize);
  });

  it('can tease with a Legendary or Mythic just past the prize', () => {
    // Every roll low: Common fillers, and the near miss always happens.
    const reel = buildReel(prize, () => 0);
    expect(['legendary', 'mythic']).toContain(reel[PRIZE_AT + 1]?.hat.tier);
    expect(reel[PRIZE_AT]).toEqual(prize);
  });

  it('fills the rest mostly with Commons, as a crate would', () => {
    const reel = buildReel(prize);
    const commons = reel.filter((tile) => tile.hat.tier === 'common').length;
    expect(commons).toBeGreaterThan(REEL_LENGTH / 4);
  });
});
