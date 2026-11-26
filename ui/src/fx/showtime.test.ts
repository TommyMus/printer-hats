import { describe, expect, it } from 'vitest';

import { TIERS } from '../hats/catalogue';
import { SHOWTIME, showtime } from './showtime';

const score = (tier: (typeof TIERS)[number]): number => {
  const show = SHOWTIME[tier];
  return (
    show.rays +
    show.raysMs / 10 +
    show.waves * 100 +
    show.glowMs / 10 +
    show.confetti +
    (show.banner ? 500 : 0) +
    (show.spotlight ? 1000 : 0)
  );
};

describe('the show for rare hats', () => {
  it('starts at Rare and grows with every tier after it', () => {
    expect(score('common')).toBe(0);
    expect(score('uncommon')).toBe(0);
    for (let i = 3; i < TIERS.length; i += 1) {
      expect(score(TIERS[i]!)).toBeGreaterThan(score(TIERS[i - 1]!));
    }
  });

  it('adds a new kind of effect at each tier from Rare up', () => {
    expect(SHOWTIME.rare.rays).toBeGreaterThan(0);
    expect(SHOWTIME.rare.waves).toBe(0);
    expect(SHOWTIME.epic.waves).toBeGreaterThan(0);
    expect(SHOWTIME.epic.banner).toBe(false);
    expect(SHOWTIME.legendary.banner).toBe(true);
    expect(SHOWTIME.legendary.spotlight).toBe(false);
    expect(SHOWTIME.mythic.spotlight).toBe(true);
  });

  it('takes the whole screen for a Mythic, then cleans up after itself', async () => {
    const stage = document.createElement('div');
    stage.style.cssText = 'position:relative;width:600px;height:200px';
    const card = document.createElement('div');
    card.append(stage);
    document.body.append(card);
    const before = document.body.children.length;
    showtime({
      tier: 'mythic',
      stage,
      card,
      from: { x: 100, y: 100 },
      colour: '#e11d48',
      bannerText: 'MYTHIC!',
      title: 'MYTHIC',
      name: "The Gentleman's Grey Flat Cap",
    });
    // The spotlight and the screen-wide confetti sit over the whole page.
    expect(document.body.children.length).toBe(before + 2);
    expect(stage.children.length).toBeGreaterThan(10);
    await expect
      .poll(() => document.body.children.length, { timeout: 9000 })
      .toBe(before);
    await expect.poll(() => stage.children.length, { timeout: 9000 }).toBe(0);
    card.remove();
  }, 12000);

  it('draws nothing extra for a Common', () => {
    const stage = document.createElement('div');
    const card = document.createElement('div');
    card.append(stage);
    document.body.append(card);
    showtime({
      tier: 'common',
      stage,
      card,
      from: { x: 0, y: 0 },
      colour: '#6b7280',
      bannerText: '',
      title: '',
      name: '',
    });
    expect(stage.children.length).toBe(0);
    card.remove();
  });
});
