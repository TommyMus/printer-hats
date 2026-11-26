// How big an opening is for each tier: how long the crate shakes, how many
// ticks the build-up plays, how many sparks fly and how hard the reveal hits.
// A Common is over in under a second; the Grey Flat Cap takes its time.

import type { Tier } from '../hats/catalogue';

export interface TierFx {
  /** How long the crate shakes before it opens, in ms. */
  readonly shakeMs: number;
  /** How far the crate swings at its wildest, in degrees. */
  readonly swing: number;
  /** Ticks of the build-up, closer together as it goes on. */
  readonly ticks: number;
  /** Sparks that burst out when the hat appears. */
  readonly sparks: number;
  /** How far the hat overshoots as it pops in. */
  readonly pop: number;
  /** A flash of the tier's colour over the card. */
  readonly flash: boolean;
  /** The whole card shudders as the hat lands. */
  readonly quake: boolean;
  /** How long the slot-machine reel runs before it settles, in ms. */
  readonly spinMs: number;
}

export const TIER_FX: Readonly<Record<Tier, TierFx>> = {
  common: {
    shakeMs: 700,
    swing: 6,
    ticks: 4,
    sparks: 0,
    pop: 1.05,
    flash: false,
    quake: false,
    spinMs: 3800,
  },
  uncommon: {
    shakeMs: 1000,
    swing: 8,
    ticks: 6,
    sparks: 8,
    pop: 1.12,
    flash: false,
    quake: false,
    spinMs: 4300,
  },
  rare: {
    shakeMs: 1400,
    swing: 10,
    ticks: 9,
    sparks: 16,
    pop: 1.2,
    flash: false,
    quake: false,
    spinMs: 4900,
  },
  epic: {
    shakeMs: 1900,
    swing: 12,
    ticks: 12,
    sparks: 28,
    pop: 1.3,
    flash: true,
    quake: false,
    spinMs: 5600,
  },
  legendary: {
    shakeMs: 2500,
    swing: 14,
    ticks: 16,
    sparks: 45,
    pop: 1.4,
    flash: true,
    quake: true,
    spinMs: 6500,
  },
  mythic: {
    shakeMs: 3400,
    swing: 16,
    ticks: 22,
    sparks: 80,
    pop: 1.55,
    flash: true,
    quake: true,
    spinMs: 7800,
  },
};
