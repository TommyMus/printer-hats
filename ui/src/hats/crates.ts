// The three crate types, named after Prusa printers. The longer the print,
// the bigger the printer and the better the odds:
//
//   MINI      a print under 1 hour
//   CORE One  a print from 1 hour up to 1 day
//   XL        a print over 1 day
//
// Each crate has its own tier weights and variant weights. In every crate,
// each Legendary hat stays more likely than the one Mythic hat, so the Grey
// Flat Cap is always the rarest single hat (a test checks it).

import type { Tier } from './catalogue';

export const CRATE_KINDS = ['mini', 'core', 'xl'] as const;

export type CrateKind = (typeof CRATE_KINDS)[number];

export interface CrateType {
  readonly kind: CrateKind;
  /** The printer model the core draws for this crate's picture. */
  readonly model: string;
  /** Prints shorter than this (in ms) earn this crate; Infinity for the last. */
  readonly upTo: number;
  /** How likely each tier is, in parts per 10 000. */
  readonly tiers: Readonly<Record<Tier, number>>;
  /** How likely Foil and Ultraglow are, in parts per 10 000. */
  readonly variants: { readonly foil: number; readonly ultraglow: number };
  /** The colour of the crate's bands. */
  readonly band: string;
  /** Crates of this kind everyone starts with. */
  readonly welcome: number;
}

const HOUR = 60 * 60 * 1000;

export const CRATES: Readonly<Record<CrateKind, CrateType>> = {
  mini: {
    kind: 'mini',
    model: 'MINI',
    upTo: HOUR,
    tiers: {
      common: 5516,
      uncommon: 2480,
      rare: 1200,
      epic: 540,
      legendary: 252,
      mythic: 12,
    },
    variants: { foil: 450, ultraglow: 50 },
    band: '#fa6831',
    welcome: 2,
  },
  core: {
    kind: 'core',
    model: 'COREONE',
    upTo: 24 * HOUR,
    tiers: {
      common: 3656,
      uncommon: 3000,
      rare: 1980,
      epic: 900,
      legendary: 434,
      mythic: 30,
    },
    variants: { foil: 650, ultraglow: 70 },
    band: '#aeb8c0',
    welcome: 1,
  },
  xl: {
    kind: 'xl',
    model: 'XL',
    upTo: Number.POSITIVE_INFINITY,
    tiers: {
      common: 1626,
      uncommon: 3000,
      rare: 2700,
      epic: 1760,
      legendary: 854,
      mythic: 60,
    },
    variants: { foil: 850, ultraglow: 110 },
    band: '#e3b23c',
    welcome: 0,
  },
};

/** Which crate a print of this length earns. */
export const crateFor = (durationMs: number): CrateKind => {
  for (const kind of CRATE_KINDS) {
    if (durationMs < CRATES[kind].upTo) return kind;
  }
  return 'xl';
};

/** A count for each crate kind. */
export type PerCrate = Readonly<Record<CrateKind, number>>;

export const NO_CRATES: PerCrate = { mini: 0, core: 0, xl: 0 };

/** Reads a stored count for each kind, where an old record has none. */
export const perCrateOf = (value: unknown): PerCrate => {
  const record =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : {};
  const count = (kind: CrateKind) =>
    typeof record[kind] === 'number' ? record[kind] : 0;
  return { mini: count('mini'), core: count('core'), xl: count('xl') };
};

/** Reads a stored crate kind, where an old item has none. */
export const crateKindOf = (value: unknown): CrateKind | undefined =>
  value === 'mini' || value === 'core' || value === 'xl' ? value : undefined;
