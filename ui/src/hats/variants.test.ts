import { describe, expect, it } from 'vitest';

import {
  rollVariant,
  VARIANT_WEIGHTS,
  variantOdds,
  variantOf,
} from './variants';

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 2 ** 32;
  return seed / 2 ** 32;
};

describe('variants', () => {
  it('makes a low roll Normal and the very top Ultraglow', () => {
    expect(rollVariant(() => 0)).toBe('normal');
    expect(rollVariant(() => 0.5)).toBe('normal');
    expect(rollVariant(() => 0.999)).toBe('ultraglow');
    expect(rollVariant(() => 0.97)).toBe('foil');
  });

  it('makes Ultraglow much rarer than Foil, and both rare', () => {
    expect(VARIANT_WEIGHTS.ultraglow * 5).toBeLessThan(VARIANT_WEIGHTS.foil);
    expect(variantOdds('foil')).toBe(0.045);
    expect(variantOdds('ultraglow')).toBe(0.005);
    expect(
      variantOdds('normal') + variantOdds('foil') + variantOdds('ultraglow'),
    ).toBeCloseTo(1);
  });

  it('rolls each about as often as its weight says', () => {
    const random = seeded(7);
    const counts = { normal: 0, foil: 0, ultraglow: 0 };
    const rolls = 200_000;
    for (let i = 0; i < rolls; i += 1) counts[rollVariant(random)] += 1;
    expect(counts.foil / rolls).toBeCloseTo(0.045, 2);
    expect(counts.ultraglow / rolls).toBeCloseTo(0.005, 2);
  });

  it('reads an item saved before variants existed as Normal', () => {
    expect(variantOf(undefined)).toBe('normal');
    expect(variantOf('sparkly')).toBe('normal');
    expect(variantOf('foil')).toBe('foil');
  });
});
