// The crate's moves, with the Web Animations API: the shake before it opens,
// and the pop, sparks, flash and quake when the hat appears. Each grows with
// the tier, as `tiers.ts` sets out.

import { type Tier, TIERS } from '../hats/catalogue';
import { TIER_FX } from './tiers';

/** True when the person asked the system for less motion. */
export const reduceMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const settle = async (animation: Animation): Promise<void> => {
  try {
    await animation.finished;
  } catch {
    // Cancelled early, such as when the page changes. Nothing to wait for.
  }
};

/**
 * Shakes the crate harder and harder, glowing in the tier's colour at the
 * end for an Epic or rarer, then lets it vanish.
 */
export const shakeCrate = async (
  crate: HTMLElement,
  tier: Tier,
  colour: string,
): Promise<void> => {
  const { shakeMs, swing } = TIER_FX[tier];
  const steps = Math.max(6, Math.round(shakeMs / 70));
  const glows = tier === 'epic' || tier === 'legendary' || tier === 'mythic';
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const progress = i / steps;
    const angle = (i % 2 === 0 ? -1 : 1) * swing * progress;
    const scale = 1 + 0.25 * progress;
    const glow = glows && progress > 0.6 ? (progress - 0.6) * 60 : 0;
    frames.push({
      transform: `rotate(${String(angle)}deg) scale(${String(scale)})`,
      filter: `drop-shadow(0 0 ${String(glow)}px ${colour})`,
    });
  }
  frames.push({ transform: 'rotate(0deg) scale(1.4)', opacity: 0 });
  await settle(crate.animate(frames, { duration: shakeMs, easing: 'ease-in' }));
};

/** The hat pops in, overshooting more for a rarer tier. */
export const popHat = (hat: HTMLElement, tier: Tier): void => {
  const { pop } = TIER_FX[tier];
  hat.animate(
    [
      { transform: 'scale(0.2) rotate(-12deg)', opacity: 0 },
      {
        transform: `scale(${String(pop)}) rotate(4deg)`,
        opacity: 1,
        offset: 0.6,
      },
      { transform: 'scale(1) rotate(0deg)', opacity: 1 },
    ],
    { duration: 350 + 120 * TIERS.indexOf(tier), easing: 'ease-out' },
  );
};

/** A point inside `stage`, in pixels from its top left corner. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The middle of `element`, measured from the top left of `stage`. */
export const centreOf = (element: HTMLElement, stage: HTMLElement): Point => {
  const box = element.getBoundingClientRect();
  const frame = stage.getBoundingClientRect();
  return {
    x: box.left + box.width / 2 - frame.left,
    y: box.top + box.height / 2 - frame.top,
  };
};

/** Sparks fly out from `from` (the hat) in the tier's colour. */
export const burst = (
  stage: HTMLElement,
  tier: Tier,
  colour: string,
  from: Point,
  count?: number,
): void => {
  const sparks = count ?? TIER_FX[tier].sparks;
  for (let i = 0; i < sparks; i += 1) {
    const spark = document.createElement('span');
    const size = 3 + Math.random() * 5;
    spark.style.cssText = `position:absolute;left:${String(from.x)}px;top:${String(from.y)}px;width:${String(size)}px;height:${String(size)}px;border-radius:9999px;pointer-events:none;background:${i % 4 === 0 ? '#ffffff' : colour};`;
    stage.append(spark);
    const angle = Math.random() * Math.PI * 2;
    const distance = 60 + Math.random() * (80 + sparks * 2);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    const motion = spark.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        {
          transform: `translate(${String(x)}px, ${String(y)}px) scale(0.2)`,
          opacity: 0,
        },
      ],
      {
        duration: 700 + Math.random() * 700,
        easing: 'cubic-bezier(.2,.7,.3,1)',
      },
    );
    void settle(motion).then(() => {
      spark.remove();
    });
  }
};

/** A flash of the tier's colour around `from`, for Epic and rarer. */
export const flash = (
  stage: HTMLElement,
  tier: Tier,
  colour: string,
  from: Point,
): void => {
  if (!TIER_FX[tier].flash) return;
  const layer = document.createElement('span');
  layer.style.cssText = `position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at ${String(from.x)}px ${String(from.y)}px, ${colour} 0%, transparent 45%);`;
  stage.append(layer);
  const long = tier === 'mythic' ? 1600 : 800;
  void settle(
    layer.animate([{ opacity: 0.9 }, { opacity: 0 }], {
      duration: long,
      easing: 'ease-out',
    }),
  ).then(() => {
    layer.remove();
  });
};

/** The card shudders as a Legendary or Mythic hat lands. */
export const quake = (card: HTMLElement, tier: Tier): void => {
  if (!TIER_FX[tier].quake) return;
  const hard = tier === 'mythic' ? 6 : 3;
  const frames: Keyframe[] = [];
  for (let i = 0; i < 10; i += 1) {
    const fade = 1 - i / 10;
    frames.push({
      transform: `translate(${String((Math.random() - 0.5) * 2 * hard * fade)}px, ${String((Math.random() - 0.5) * 2 * hard * fade)}px)`,
    });
  }
  frames.push({ transform: 'translate(0, 0)' });
  card.animate(frames, { duration: tier === 'mythic' ? 700 : 450 });
};
