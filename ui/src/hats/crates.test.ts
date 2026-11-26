import { describe, expect, it } from 'vitest';

import { hatsOfTier, TIERS } from './catalogue';
import { CRATE_KINDS, crateFor, CRATES } from './crates';

const HOUR = 60 * 60 * 1000;

describe('the crate kinds', () => {
  it('gives a MINI under 1 hour, a CORE One up to a day and an XL past that', () => {
    expect(crateFor(0)).toBe('mini');
    expect(crateFor(59 * 60 * 1000)).toBe('mini');
    expect(crateFor(HOUR)).toBe('core');
    expect(crateFor(23.9 * HOUR)).toBe('core');
    expect(crateFor(24 * HOUR)).toBe('xl');
    expect(crateFor(7 * 24 * HOUR)).toBe('xl');
  });

  it('has tier weights adding up to 10 000 in every crate', () => {
    for (const kind of CRATE_KINDS) {
      expect(
        TIERS.reduce((sum, tier) => sum + CRATES[kind].tiers[tier], 0),
      ).toBe(10000);
    }
  });

  it('keeps the Grey Flat Cap the rarest single hat in every crate', () => {
    for (const kind of CRATE_KINDS) {
      const { tiers } = CRATES[kind];
      for (const tier of TIERS) {
        if (tier === 'mythic') continue;
        expect(tiers[tier] / hatsOfTier(tier).length).toBeGreaterThan(
          tiers.mythic,
        );
      }
    }
  });

  it('makes every bigger crate better at Rare and up, and at variants', () => {
    const rareOrBetter = (kind: (typeof CRATE_KINDS)[number]) =>
      TIERS.slice(2).reduce((sum, tier) => sum + CRATES[kind].tiers[tier], 0);
    expect(rareOrBetter('core')).toBeGreaterThan(rareOrBetter('mini'));
    expect(rareOrBetter('xl')).toBeGreaterThan(rareOrBetter('core'));
    for (const tier of ['rare', 'epic', 'legendary', 'mythic'] as const) {
      expect(CRATES.core.tiers[tier]).toBeGreaterThan(CRATES.mini.tiers[tier]);
      expect(CRATES.xl.tiers[tier]).toBeGreaterThan(CRATES.core.tiers[tier]);
    }
    expect(CRATES.xl.variants.foil).toBeGreaterThan(CRATES.mini.variants.foil);
    for (const kind of CRATE_KINDS) {
      expect(CRATES[kind].variants.ultraglow).toBeLessThan(
        CRATES[kind].variants.foil,
      );
    }
  });
});
