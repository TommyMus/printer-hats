// A second roll on top of the hat: most hats come out Normal, a few come out
// Foil (a holographic sheen) and a very few Ultraglow (a strong pulsing glow
// as well). It is rolled on its own, so any hat, even a Common, can be Foil,
// and a Foil Grey Flat Cap is about one in 18 500 MINI crates.

export const VARIANTS = ['normal', 'foil', 'ultraglow'] as const;

export type Variant = (typeof VARIANTS)[number];

/** How likely each special variant is, in parts per 10 000. */
export const VARIANT_WEIGHTS = {
  foil: 450,
  ultraglow: 50,
} as const;

/**
 * Rolls a variant. The special ones sit at the top of the range, so a low
 * roll is Normal, as with `rollHat`'s dice.
 */
/** How likely Foil and Ultraglow are in one kind of crate. */
export interface VariantWeights {
  readonly foil: number;
  readonly ultraglow: number;
}

export const rollVariant = (
  random: () => number = Math.random,
  /** The crate's variant weights; the MINI crate's by default. */
  weights: VariantWeights = VARIANT_WEIGHTS,
): Variant => {
  const ticket = (1 - random()) * 10000;
  if (ticket <= weights.ultraglow) return 'ultraglow';
  if (ticket <= weights.ultraglow + weights.foil) return 'foil';
  return 'normal';
};

/** The chance of a variant, as a fraction of every crate. */
export const variantOdds = (
  variant: Variant,
  weights: VariantWeights = VARIANT_WEIGHTS,
): number =>
  variant === 'normal'
    ? 1 - (weights.foil + weights.ultraglow) / 10000
    : weights[variant] / 10000;

/** Reads a variant from a saved item, where an old item has none. */
export const variantOf = (value: unknown): Variant =>
  value === 'foil' || value === 'ultraglow' ? value : 'normal';
