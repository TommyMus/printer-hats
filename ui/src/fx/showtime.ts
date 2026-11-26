// The extra show for rare hats, on top of the pop, sparks and flash in
// motion.ts. Each tier from Rare up adds a new kind of effect, so a rarer hat
// is not just bigger but looks different:
//
//   Rare       light rays behind the hat
//   Epic       + a shockwave ring, and the crate box glows
//   Legendary  + bigger rays, two shockwaves, confetti and a banner
//   Mythic     + the whole screen: it dims, a spotlight of rays, a giant
//                title, and confetti over everything
//
// Everything here is drawn with inline styles and the Web Animations API, and
// removes itself when it is done. The page skips it all for people who asked
// for less motion.

import type { Tier } from '../hats/catalogue';
import type { Point } from './motion';

export interface Showtime {
  /** How wide the rays behind the hat are, in pixels; 0 for none. */
  readonly rays: number;
  /** How long the rays turn and fade, in ms. */
  readonly raysMs: number;
  /** Shockwave rings, one after another. */
  readonly waves: number;
  /** How long the crate box glows in the tier's colour, in ms; 0 for no glow. */
  readonly glowMs: number;
  /** Pieces of confetti. */
  readonly confetti: number;
  /** A banner with the tier's name sweeps across the box. */
  readonly banner: boolean;
  /** The whole screen dims for a spotlight and a giant title. */
  readonly spotlight: boolean;
}

const NONE: Showtime = {
  rays: 0,
  raysMs: 0,
  waves: 0,
  glowMs: 0,
  confetti: 0,
  banner: false,
  spotlight: false,
};

export const SHOWTIME: Readonly<Record<Tier, Showtime>> = {
  common: NONE,
  uncommon: NONE,
  rare: { ...NONE, rays: 170, raysMs: 1500 },
  epic: { ...NONE, rays: 240, raysMs: 2300, waves: 1, glowMs: 2600 },
  legendary: {
    rays: 340,
    raysMs: 3200,
    waves: 2,
    glowMs: 4200,
    confetti: 80,
    banner: true,
    spotlight: false,
  },
  mythic: {
    rays: 420,
    raysMs: 4600,
    waves: 3,
    glowMs: 6500,
    confetti: 180,
    banner: true,
    spotlight: true,
  },
};

/** Colours the confetti is cut from: the tier's colour, white and Prusa Orange. */
const confettiColours = (colour: string): string[] => [
  colour,
  colour,
  '#ffffff',
  '#fa6831',
  '#ffe14d',
];

const settle = async (animation: Animation): Promise<void> => {
  try {
    await animation.finished;
  } catch {
    // Cancelled early; nothing to wait for.
  }
};

/** Runs an animation on an element made for it, then removes the element. */
const play = (
  element: HTMLElement,
  frames: Keyframe[],
  options: KeyframeAnimationOptions,
): void => {
  void settle(element.animate(frames, options)).then(() => {
    element.remove();
  });
};

const px = (value: number): string => `${String(value)}px`;

/** Turning beams of light behind the hat. */
export const rays = (
  stage: HTMLElement,
  from: Point,
  colour: string,
  size: number,
  ms: number,
): void => {
  if (size <= 0) return;
  const beam = document.createElement('span');
  beam.style.cssText = [
    'position:absolute',
    `left:${px(from.x)}`,
    `top:${px(from.y)}`,
    `width:${px(size)}`,
    `height:${px(size)}`,
    'border-radius:9999px',
    'pointer-events:none',
    `background:repeating-conic-gradient(${colour} 0deg 9deg, transparent 9deg 24deg)`,
    'mask-image:radial-gradient(circle, transparent 12%, #000 30%, transparent 70%)',
    '-webkit-mask-image:radial-gradient(circle, transparent 12%, #000 30%, transparent 70%)',
  ].join(';');
  stage.append(beam);
  play(
    beam,
    [
      {
        transform: 'translate(-50%, -50%) rotate(0deg) scale(0.2)',
        opacity: 0,
      },
      {
        transform: 'translate(-50%, -50%) rotate(40deg) scale(1)',
        opacity: 0.42,
        offset: 0.2,
      },
      {
        transform: 'translate(-50%, -50%) rotate(110deg) scale(1.05)',
        opacity: 0.34,
        offset: 0.75,
      },
      {
        transform: 'translate(-50%, -50%) rotate(150deg) scale(1.1)',
        opacity: 0,
      },
    ],
    { duration: ms, easing: 'ease-out' },
  );
};

/** Rings that rush out from the hat. */
export const shockwaves = (
  stage: HTMLElement,
  from: Point,
  colour: string,
  count: number,
): void => {
  for (let i = 0; i < count; i += 1) {
    const ring = document.createElement('span');
    ring.style.cssText = [
      'position:absolute',
      `left:${px(from.x)}`,
      `top:${px(from.y)}`,
      'width:40px',
      'height:40px',
      'border-radius:9999px',
      'pointer-events:none',
      `border:3px solid ${colour}`,
      `box-shadow:0 0 12px ${colour}`,
    ].join(';');
    stage.append(ring);
    play(
      ring,
      [
        { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 1 },
        { transform: 'translate(-50%, -50%) scale(9)', opacity: 0 },
      ],
      {
        duration: 900,
        delay: i * 220,
        easing: 'cubic-bezier(.2,.7,.3,1)',
        fill: 'backwards',
      },
    );
  }
};

/** The crate box glows and pulses in the tier's colour for a while. */
export const glow = (card: HTMLElement, colour: string, ms: number): void => {
  if (ms <= 0) return;
  void settle(
    card.animate(
      [
        { boxShadow: `0 0 0 0 ${colour}00` },
        { boxShadow: `0 0 28px 6px ${colour}` },
        { boxShadow: `0 0 10px 2px ${colour}aa` },
        { boxShadow: `0 0 28px 6px ${colour}` },
        { boxShadow: `0 0 0 0 ${colour}00` },
      ],
      { duration: ms, easing: 'ease-in-out' },
    ),
  );
};

/**
 * Confetti. Over the box it bursts up from the hat and falls; with
 * `everywhere` it rains from the top of the whole screen.
 */
export const confetti = (
  stage: HTMLElement,
  from: Point,
  colour: string,
  count: number,
  everywhere = false,
): void => {
  if (count <= 0) return;
  let layer = stage;
  let fixed: HTMLElement | undefined;
  if (everywhere) {
    fixed = document.createElement('div');
    fixed.style.cssText =
      'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:2147483000';
    document.body.append(fixed);
    layer = fixed;
  }
  const colours = confettiColours(colour);
  const width = everywhere ? window.innerWidth : stage.clientWidth;
  const height = everywhere ? window.innerHeight : stage.clientHeight;
  let longest = 0;
  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('span');
    const w = 5 + Math.random() * 5;
    const startX = everywhere ? Math.random() * width : from.x;
    const startY = everywhere ? -20 : from.y;
    piece.style.cssText = [
      'position:absolute',
      `left:${px(startX)}`,
      `top:${px(startY)}`,
      `width:${px(w)}`,
      `height:${px(w * 1.6)}`,
      'border-radius:1px',
      'pointer-events:none',
      `background:${colours[i % colours.length] ?? colour}`,
    ].join(';');
    layer.append(piece);
    const drift = (Math.random() - 0.5) * (everywhere ? 240 : 360);
    const rise = everywhere ? 0 : -(60 + Math.random() * 90);
    const fall = everywhere ? height + 40 : height - from.y + 30;
    const spin = (Math.random() - 0.5) * 1440;
    const duration = 1600 + Math.random() * 1800;
    const delay = Math.random() * (everywhere ? 900 : 150);
    longest = Math.max(longest, duration + delay);
    play(
      piece,
      [
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
        {
          transform: `translate(${px(drift * 0.4)}, ${px(rise)}) rotate(${String(spin * 0.3)}deg)`,
          opacity: 1,
          offset: 0.25,
        },
        {
          transform: `translate(${px(drift)}, ${px(fall)}) rotate(${String(spin)}deg)`,
          opacity: 0.9,
        },
      ],
      {
        duration,
        delay,
        easing: 'cubic-bezier(.3,.1,.6,1)',
        fill: 'backwards',
      },
    );
  }
  if (fixed !== undefined) {
    const holder = fixed;
    setTimeout(() => {
      holder.remove();
    }, longest + 200);
  }
};

/** A banner with the tier's name that sweeps across the box. */
export const banner = (
  stage: HTMLElement,
  text: string,
  colour: string,
): void => {
  const band = document.createElement('span');
  band.textContent = text;
  band.style.cssText = [
    'position:absolute',
    'left:50%',
    'top:50%',
    'white-space:nowrap',
    'pointer-events:none',
    'font-size:44px',
    'font-weight:900',
    'font-style:italic',
    'letter-spacing:0.06em',
    `color:${colour}`,
    `text-shadow:0 0 6px #fff, 0 0 18px ${colour}, 0 0 36px ${colour}`,
  ].join(';');
  stage.append(band);
  play(
    band,
    [
      {
        transform: 'translate(-50%, -50%) translateX(-120%) skewX(-12deg)',
        opacity: 0,
      },
      {
        transform:
          'translate(-50%, -50%) translateX(0) skewX(-12deg) scale(1.1)',
        opacity: 1,
        offset: 0.25,
      },
      {
        transform: 'translate(-50%, -50%) translateX(0) skewX(-8deg) scale(1)',
        opacity: 1,
        offset: 0.7,
      },
      {
        transform: 'translate(-50%, -50%) translateX(120%) skewX(-12deg)',
        opacity: 0,
      },
    ],
    { duration: 2000, easing: 'ease-in-out' },
  );
};

/**
 * The whole screen, for the rarest hat: the page dims, a giant spotlight of
 * rays turns, a huge title zooms in with the hat's name under it, and it all
 * fades away after a few seconds.
 */
export const spotlight = (
  title: string,
  name: string,
  colour: string,
): void => {
  const veil = document.createElement('div');
  veil.style.cssText = [
    'position:fixed',
    'inset:0',
    'pointer-events:none',
    'z-index:2147482000',
    'display:grid',
    'place-items:center',
    'overflow:hidden',
    `background:radial-gradient(circle, ${colour}33 0%, rgba(0,0,0,0.82) 60%)`,
  ].join(';');
  const beam = document.createElement('div');
  beam.style.cssText = [
    'position:absolute',
    'left:50%',
    'top:50%',
    'width:150vmax',
    'height:150vmax',
    'border-radius:9999px',
    `background:repeating-conic-gradient(${colour}88 0deg 6deg, transparent 6deg 18deg)`,
    'mask-image:radial-gradient(circle, transparent 5%, #000 20%, transparent 60%)',
    '-webkit-mask-image:radial-gradient(circle, transparent 5%, #000 20%, transparent 60%)',
  ].join(';');
  const words = document.createElement('div');
  words.style.cssText =
    'position:relative;text-align:center;font-family:inherit';
  const big = document.createElement('div');
  big.textContent = title;
  big.style.cssText = [
    'font-size:min(16vw, 150px)',
    'font-weight:900',
    'line-height:1',
    'letter-spacing:0.08em',
    'color:#fff',
    `text-shadow:0 0 12px ${colour}, 0 0 40px ${colour}, 0 0 90px ${colour}`,
  ].join(';');
  const small = document.createElement('div');
  small.textContent = name;
  small.style.cssText = [
    'margin-top:12px',
    'font-size:min(5vw, 34px)',
    'font-weight:700',
    `color:${colour}`,
    'text-shadow:0 0 10px #000',
  ].join(';');
  words.append(big, small);
  veil.append(beam, words);
  document.body.append(veil);

  const total = 4200;
  beam.animate(
    [
      { transform: 'translate(-50%, -50%) rotate(0deg)' },
      { transform: 'translate(-50%, -50%) rotate(90deg)' },
    ],
    { duration: total, easing: 'linear' },
  );
  big.animate(
    [
      { transform: 'scale(3)', filter: 'blur(12px)', opacity: 0 },
      { transform: 'scale(1)', filter: 'blur(0)', opacity: 1, offset: 0.15 },
      { transform: 'scale(1.06)', opacity: 1, offset: 0.8 },
      { transform: 'scale(1.3)', opacity: 0 },
    ],
    { duration: total, easing: 'ease-out' },
  );
  small.animate(
    [
      { transform: 'translateY(20px)', opacity: 0 },
      { transform: 'translateY(20px)', opacity: 0, offset: 0.15 },
      { transform: 'translateY(0)', opacity: 1, offset: 0.3 },
      { transform: 'translateY(0)', opacity: 1, offset: 0.8 },
      { transform: 'translateY(0)', opacity: 0 },
    ],
    { duration: total },
  );
  play(
    veil,
    [
      { opacity: 0 },
      { opacity: 1, offset: 0.08 },
      { opacity: 1, offset: 0.85 },
      { opacity: 0 },
    ],
    { duration: total, easing: 'ease-in-out' },
  );
};

/** All of a tier's show, at the hat. */
export const showtime = (options: {
  readonly tier: Tier;
  readonly stage: HTMLElement;
  readonly card: HTMLElement;
  readonly from: Point;
  readonly colour: string;
  /** The banner's words, such as "LEGENDARY!". */
  readonly bannerText: string;
  /** The spotlight's title and the hat's name under it. */
  readonly title: string;
  readonly name: string;
}): void => {
  const show = SHOWTIME[options.tier];
  const { stage, from, colour } = options;
  if (show.spotlight) spotlight(options.title, options.name, colour);
  rays(stage, from, colour, show.rays, show.raysMs);
  shockwaves(stage, from, colour, show.waves);
  glow(options.card, colour, show.glowMs);
  if (show.banner) banner(stage, options.bannerText, colour);
  confetti(
    stage,
    from,
    colour,
    show.spotlight ? Math.round(show.confetti / 3) : show.confetti,
  );
  if (show.spotlight) confetti(stage, from, colour, show.confetti, true);
};
