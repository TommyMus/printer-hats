// The hat catalogue: every hat a crate can drop, its rarity and how likely
// each rarity is.
//
// Plain TypeScript with no import from the library, so the art script in
// `scripts/` can read it with Node alone.
//
// Each hat is one shape in one finish. A shape has four plain colours, a
// Gold finish and a Galaxy finish. A plain colour keeps the shape's own
// tier, Gold lifts it one tier and Galaxy two, never past Legendary. Mythic
// is kept for one hat: the Grey Flat Cap.

export const TIERS = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
] as const;

export type Tier = (typeof TIERS)[number];

/**
 * How likely each tier is when a crate is opened, in parts per 10 000.
 * They add up to 10 000. The Grey Flat Cap drops about once in 830 crates.
 */
export const TIER_WEIGHTS: Readonly<Record<Tier, number>> = {
  common: 5516,
  uncommon: 2480,
  rare: 1200,
  epic: 540,
  // Fourteen legendary hats share this, so each one is 1 in about 560:
  // still more likely than the Grey Flat Cap alone, as the test checks.
  legendary: 252,
  mythic: 12,
};

/** The colour of each tier's label and frame, as TF2 colours its qualities. */
export const TIER_COLOURS: Readonly<Record<Tier, string>> = {
  common: '#6b7280',
  uncommon: '#16a34a',
  rare: '#2563eb',
  epic: '#9333ea',
  legendary: '#ea580c',
  mythic: '#e11d48',
};

export type ShapeId =
  | 'flat-cap'
  | 'top-hat'
  | 'bowler'
  | 'fedora'
  | 'cowboy'
  | 'beanie'
  | 'baseball-cap'
  | 'party-hat'
  | 'crown'
  | 'wizard'
  | 'tricorne'
  | 'viking'
  | 'chef'
  | 'graduation'
  | 'propeller'
  | 'santa'
  | 'hard-hat'
  | 'sombrero'
  | 'beret'
  | 'fez'
  | 'witch'
  | 'bucket'
  | 'halo'
  | 'spool';

export type Finish = 'plain' | 'gold' | 'galaxy';

/** The colours one hat is drawn in. */
export interface Paint {
  /** The hat's body. */
  readonly main: string;
  /** Shadows and the underside. */
  readonly dark: string;
  /** Highlights. */
  readonly light: string;
  /** A band, a trim or a gem. */
  readonly accent: string;
}

export interface Hat {
  /** Stable id, saved in the inventory: `<shape>-<colour>`. Never rename one. */
  readonly id: string;
  readonly shape: ShapeId;
  readonly finish: Finish;
  /** The colour's key, such as `grey` or `gold`. */
  readonly colour: string;
  readonly tier: Tier;
  readonly paint: Paint;
}

interface Colour {
  readonly key: string;
  readonly main: string;
  readonly accent: string;
}

// Each colour is a Prusament colour, with the hex Prusa publishes for it
// (help.prusa3d.com, "HueForge filament transparency values and hexcodes").
// The keys are the old plain names and stay as they are: they are part of
// every hat id, which inventories store. The names people read are in
// locales/en.json under hats.colour.<key>.
const C = {
  grey: { key: 'grey', main: '#354046', accent: '#1f2937' }, // Gentleman's Grey
  silver: { key: 'silver', main: '#aeb8c0', accent: '#d03036' }, // My Silverness
  black: { key: 'black', main: '#24292a', accent: '#d03036' }, // Jet Black
  white: { key: 'white', main: '#e6eaed', accent: '#0682ac' }, // Pristine White
  red: { key: 'red', main: '#d03036', accent: '#24292a' }, // Lipstick Red
  orange: { key: 'orange', main: '#fa6831', accent: '#24292a' }, // Prusa Orange
  yellow: { key: 'yellow', main: '#efd006', accent: '#24292a' }, // Pineapple Yellow
  green: { key: 'green', main: '#007248', accent: '#efd006' }, // Jungle Green
  teal: { key: 'teal', main: '#0682ac', accent: '#e6eaed' }, // Azure Blue
  blue: { key: 'blue', main: '#346ce3', accent: '#efd006' }, // Sky Blue
  navy: { key: 'navy', main: '#6f9aa9', accent: '#24292a' }, // Chalky Blue
  purple: { key: 'purple', main: '#1d1991', accent: '#efd006' }, // Shimmering Violet
  pink: { key: 'pink', main: '#e34a93', accent: '#e6eaed' }, // Ms. Pink
  brown: { key: 'brown', main: '#653525', accent: '#e7ceb4' }, // Noctua Brown
  olive: { key: 'olive', main: '#5e6344', accent: '#3f4647' }, // Army Green
} satisfies Record<string, Colour>;

/** Each shape, the tier its plain colours are, and its four plain colours. */
const SHAPES: readonly {
  shape: ShapeId;
  tier: Tier;
  colours: readonly Colour[];
}[] = [
  {
    shape: 'flat-cap',
    tier: 'epic',
    colours: [C.grey, C.brown, C.navy, C.olive],
  },
  {
    shape: 'top-hat',
    tier: 'rare',
    colours: [C.black, C.red, C.purple, C.white],
  },
  {
    shape: 'bowler',
    tier: 'uncommon',
    colours: [C.black, C.brown, C.grey, C.green],
  },
  {
    shape: 'fedora',
    tier: 'uncommon',
    colours: [C.brown, C.grey, C.black, C.teal],
  },
  {
    shape: 'cowboy',
    tier: 'uncommon',
    colours: [C.brown, C.black, C.white, C.pink],
  },
  {
    shape: 'beanie',
    tier: 'common',
    colours: [C.red, C.blue, C.green, C.orange],
  },
  {
    shape: 'baseball-cap',
    tier: 'common',
    colours: [C.orange, C.blue, C.red, C.black],
  },
  {
    shape: 'party-hat',
    tier: 'common',
    colours: [C.pink, C.blue, C.yellow, C.green],
  },
  { shape: 'crown', tier: 'epic', colours: [C.silver, C.red, C.green, C.blue] },
  {
    shape: 'wizard',
    tier: 'rare',
    colours: [C.blue, C.purple, C.navy, C.green],
  },
  {
    shape: 'tricorne',
    tier: 'rare',
    colours: [C.black, C.navy, C.brown, C.red],
  },
  {
    shape: 'viking',
    tier: 'rare',
    colours: [C.grey, C.brown, C.black, C.silver],
  },
  {
    shape: 'chef',
    tier: 'uncommon',
    colours: [C.white, C.black, C.red, C.blue],
  },
  {
    shape: 'graduation',
    tier: 'rare',
    colours: [C.black, C.navy, C.red, C.green],
  },
  {
    shape: 'propeller',
    tier: 'uncommon',
    colours: [C.orange, C.blue, C.red, C.green],
  },
  {
    shape: 'santa',
    tier: 'uncommon',
    colours: [C.red, C.green, C.blue, C.pink],
  },
  {
    shape: 'hard-hat',
    tier: 'common',
    colours: [C.yellow, C.orange, C.white, C.blue],
  },
  {
    shape: 'sombrero',
    tier: 'uncommon',
    colours: [C.yellow, C.brown, C.red, C.green],
  },
  { shape: 'beret', tier: 'common', colours: [C.red, C.black, C.navy, C.pink] },
  {
    shape: 'fez',
    tier: 'uncommon',
    colours: [C.red, C.black, C.green, C.purple],
  },
  {
    shape: 'witch',
    tier: 'rare',
    colours: [C.black, C.purple, C.green, C.orange],
  },
  {
    shape: 'bucket',
    tier: 'common',
    colours: [C.olive, C.white, C.yellow, C.teal],
  },
  { shape: 'halo', tier: 'epic', colours: [C.yellow, C.white, C.pink, C.teal] },
  { shape: 'spool', tier: 'epic', colours: [C.orange, C.black, C.teal, C.red] },
];

// Lighten (positive) or darken (negative) a #rrggbb colour by a fraction.
const shade = (hex: string, amount: number): string => {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const c = (n >> shift) & 0xff;
    const out = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount);
    return Math.round(Math.min(255, Math.max(0, out)));
  };
  const rgb = (channel(16) << 16) | (channel(8) << 8) | channel(0);
  return `#${rgb.toString(16).padStart(6, '0')}`;
};

const paintOf = (main: string, accent: string): Paint => ({
  main,
  dark: shade(main, -0.32),
  light: shade(main, 0.35),
  accent,
});

const GOLD: Paint = {
  main: '#e3b23c',
  dark: '#a87a12',
  light: '#ffe58a',
  accent: '#c0392b',
};

const GALAXY: Paint = {
  main: '#2f2270',
  dark: '#160f35',
  light: '#7b5cf0',
  accent: '#f0abfc',
};

const lift = (tier: Tier, by: number): Tier => {
  const at = Math.min(TIERS.indexOf(tier) + by, TIERS.indexOf('legendary'));
  return TIERS[at] ?? tier;
};

const build = (): readonly Hat[] => {
  const hats: Hat[] = [];
  for (const { shape, tier, colours } of SHAPES) {
    for (const colour of colours) {
      const mythic = shape === 'flat-cap' && colour.key === 'grey';
      hats.push({
        id: `${shape}-${colour.key}`,
        shape,
        finish: 'plain',
        colour: colour.key,
        tier: mythic ? 'mythic' : tier,
        paint: paintOf(colour.main, colour.accent),
      });
    }
    hats.push({
      id: `${shape}-gold`,
      shape,
      finish: 'gold',
      colour: 'gold',
      tier: lift(tier, 1),
      paint: GOLD,
    });
    hats.push({
      id: `${shape}-galaxy`,
      shape,
      finish: 'galaxy',
      colour: 'galaxy',
      tier: lift(tier, 2),
      paint: GALAXY,
    });
  }
  return hats;
};

/** Every hat, in catalogue order. */
export const HATS: readonly Hat[] = build();

const BY_ID = new Map(HATS.map((hat) => [hat.id, hat]));

/** The hat with this id, or undefined for one no longer in the catalogue. */
export const hatById = (id: string): Hat | undefined => BY_ID.get(id);

/** Every hat of one tier. */
export const hatsOfTier = (tier: Tier): readonly Hat[] =>
  HATS.filter((hat) => hat.tier === tier);

/**
 * Picks a hat as a crate does: first a tier by its weight, then any hat of
 * that tier, each as likely as the next. `random` returns [0, 1), as
 * Math.random does, and is a parameter so a test can fix it.
 */
export const rollHat = (
  random: () => number = Math.random,
  /** The crate's tier weights; the MINI crate's (TIER_WEIGHTS) by default. */
  weights: Readonly<Record<Tier, number>> = TIER_WEIGHTS,
): Hat => {
  const total = TIERS.reduce((sum, tier) => sum + weights[tier], 0);
  let ticket = random() * total;
  let tier: Tier = 'common';
  for (const candidate of TIERS) {
    ticket -= weights[candidate];
    if (ticket < 0) {
      tier = candidate;
      break;
    }
  }
  const pool = hatsOfTier(tier);
  const hat = pool[Math.floor(random() * pool.length)] ?? pool[0];
  if (hat === undefined) throw new Error(`no hat of tier ${tier}`);
  return hat;
};

/** The odds of one hat, as a fraction of every crate. */
export const oddsOf = (
  hat: Hat,
  weights: Readonly<Record<Tier, number>> = TIER_WEIGHTS,
): number => weights[hat.tier] / 10000 / hatsOfTier(hat.tier).length;
