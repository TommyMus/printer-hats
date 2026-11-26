import { describe, expect, it } from 'vitest';

import {
  HATS,
  hatById,
  hatsOfTier,
  oddsOf,
  rollHat,
  TIER_WEIGHTS,
  TIERS,
} from './catalogue';

/** A small seeded generator, so a run of rolls is the same every time. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 2 ** 32;
  return seed / 2 ** 32;
};

describe('the catalogue', () => {
  it('holds more than 100 hats, each id once', () => {
    expect(HATS.length).toBeGreaterThan(100);
    expect(new Set(HATS.map((hat) => hat.id)).size).toBe(HATS.length);
  });

  it('keeps Mythic for the Grey Flat Cap alone', () => {
    expect(hatsOfTier('mythic').map((hat) => hat.id)).toEqual([
      'flat-cap-grey',
    ]);
    expect(hatById('flat-cap-brown')?.tier).toBe('epic');
  });

  it('has a hat in every tier, and weights that add up to 10 000', () => {
    for (const tier of TIERS)
      expect(hatsOfTier(tier).length).toBeGreaterThan(0);
    expect(TIERS.reduce((sum, tier) => sum + TIER_WEIGHTS[tier], 0)).toBe(
      10000,
    );
  });

  it('makes the Grey Flat Cap the least likely hat of all', () => {
    const grey = oddsOf(hatById('flat-cap-grey')!);
    for (const hat of HATS) {
      if (hat.id !== 'flat-cap-grey') expect(oddsOf(hat)).toBeGreaterThan(grey);
    }
    expect(grey).toBeCloseTo(0.0012, 4);
  });
});

describe('rollHat', () => {
  it('lands on Mythic only at the very top of the range', () => {
    expect(rollHat(() => 0.9995).id).toBe('flat-cap-grey');
    expect(rollHat(() => 0).tier).toBe('common');
  });

  it('drops each tier about as often as its weight says', () => {
    const random = seeded(42);
    const counts: Record<string, number> = {};
    const rolls = 200_000;
    for (let i = 0; i < rolls; i += 1) {
      const tier = rollHat(random).tier;
      counts[tier] = (counts[tier] ?? 0) + 1;
    }
    for (const tier of TIERS) {
      const expected = TIER_WEIGHTS[tier] / 10000;
      expect(Math.abs((counts[tier] ?? 0) / rolls - expected)).toBeLessThan(
        Math.max(0.005, expected * 0.25),
      );
    }
  });
});
