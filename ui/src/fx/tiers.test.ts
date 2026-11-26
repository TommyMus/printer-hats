import { describe, expect, it } from 'vitest';

import { TIERS } from '../hats/catalogue';
import { TIER_FX } from './tiers';

describe('the opening for each tier', () => {
  it('grows longer and bigger from Common to Mythic', () => {
    for (let i = 1; i < TIERS.length; i += 1) {
      const before = TIER_FX[TIERS[i - 1]!];
      const after = TIER_FX[TIERS[i]!];
      expect(after.shakeMs).toBeGreaterThan(before.shakeMs);
      expect(after.ticks).toBeGreaterThan(before.ticks);
      expect(after.sparks).toBeGreaterThanOrEqual(before.sparks);
      expect(after.pop).toBeGreaterThan(before.pop);
      expect(after.spinMs).toBeGreaterThan(before.spinMs);
    }
  });

  it('keeps a Common short, under a second', () => {
    expect(TIER_FX.common.shakeMs).toBeLessThan(1000);
  });
});
