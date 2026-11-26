// Draws every hat on one sheet, grouped by rarity: hat-catalogue.svg.
// Run it from ui/ with: npx tsx scripts/hat-sheet.ts
/* eslint-disable no-console, @typescript-eslint/restrict-template-expressions -- a drawing script, every template is coordinates */
import { writeFileSync } from 'node:fs';
import {
  HATS,
  TIERS,
  TIER_COLOURS,
  hatsOfTier,
  TIER_WEIGHTS,
} from '../src/hats/catalogue';
import { artSvg } from '../src/hats/art';
import english from '../src/locales/en.json' with { type: 'json' };

const words = english as Record<string, string>;
const nameOf = (hat: (typeof HATS)[number]): string =>
  hat.tier === 'mythic'
    ? (words['hats.name.mythic'] ?? hat.id)
    : `${words[`hats.colour.${hat.colour}`] ?? hat.colour} ${words[`hats.shape.${hat.shape}`] ?? hat.shape}`;

const cols = 12,
  cell = 110;
const rows: string[] = [];
let y = 20;
for (const tier of TIERS) {
  const hats = hatsOfTier(tier);
  rows.push(
    `<text x="20" y="${y + 18}" font-family="sans-serif" font-size="18" font-weight="700" fill="${TIER_COLOURS[tier]}">${tier.toUpperCase()} — ${hats.length} hats, ${(TIER_WEIGHTS[tier] / 100).toFixed(1)}% per crate</text>`,
  );
  y += 30;
  hats.forEach((hat, i) => {
    const x = 20 + (i % cols) * cell,
      yy = y + Math.floor(i / cols) * (cell + 14);
    const inner = artSvg(hat, { printerColour: '#4b5563' }).replace(
      '<svg ',
      `<svg x="${x + 15}" y="${yy}" width="80" height="88" `,
    );
    rows.push(
      `<rect x="${x + 5}" y="${yy - 4}" width="${cell - 10}" height="${cell + 10}" rx="8" fill="#1f2937" stroke="${TIER_COLOURS[tier]}" stroke-width="2"/>`,
    );
    rows.push(inner);
    rows.push(
      `<text x="${x + cell / 2}" y="${yy + 100}" text-anchor="middle" font-family="sans-serif" font-size="8.5" fill="#e5e7eb">${nameOf(hat).replace("'", '&#39;')}</text>`,
    );
  });
  y += Math.ceil(hats.length / cols) * (cell + 14) + 16;
}
const w = 20 + cols * cell + 20;
writeFileSync(
  'hat-catalogue.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${y}"><rect width="100%" height="100%" fill="#111827"/>${rows.join('')}</svg>`,
);
console.log(
  'hats',
  HATS.length,
  Object.fromEntries(TIERS.map((t) => [t, hatsOfTier(t).length])),
);
