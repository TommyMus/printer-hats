// The crate's sounds, made in the browser with the Web Audio API, so the
// module ships no audio files. Two parts: the build-up while the crate shakes
// (ticks that come faster and faster) and the reveal, which grows from one
// short blip for a Common to a long fanfare for the Grey Flat Cap.
//
// A browser lets a page make sound only after a click, so `unlock` is called
// from the click on "Open a crate" before anything waits.

import type { Tier } from '../hats/catalogue';
import { TIER_FX } from './tiers';

type Wave = OscillatorType;

let context: AudioContext | undefined;

/** How loud everything is, from 0 to 1. Kept gentle. */
const MASTER = 0.22;

const audio = (): AudioContext | undefined => {
  if (context !== undefined) return context;
  const Ctor = globalThis.AudioContext as typeof AudioContext | undefined;
  if (Ctor === undefined) return undefined;
  try {
    context = new Ctor();
  } catch {
    return undefined;
  }
  return context;
};

/** Called from the click itself, so the browser allows the sound. */
export const unlock = (): void => {
  const ctx = audio();
  if (ctx?.state === 'suspended') void ctx.resume();
};

/** One note: a quick attack, then a fade over its length. */
const note = (
  ctx: AudioContext,
  frequency: number,
  at: number,
  length: number,
  {
    wave = 'triangle',
    volume = 1,
    vibrato = 0,
  }: { wave?: Wave; volume?: number; vibrato?: number } = {},
): void => {
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(frequency, start);
  if (vibrato > 0) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 5.5;
    depth.gain.value = vibrato;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(start);
    lfo.stop(start + length + 0.05);
  }
  const peak = MASTER * volume;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
};

/** A burst of noise, for a drum hit or a rumble. */
const noise = (
  ctx: AudioContext,
  at: number,
  length: number,
  {
    volume = 0.5,
    lowpass = 800,
    swell = false,
  }: { volume?: number; lowpass?: number; swell?: boolean } = {},
): void => {
  const start = ctx.currentTime + at;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * length));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  const peak = MASTER * volume;
  if (swell) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + length * 0.9);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  } else {
    gain.gain.setValueAtTime(peak, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  }
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
  source.stop(start + length + 0.02);
};

/** A low thump that drops in pitch, for the big reveals. */
const boom = (ctx: AudioContext, at: number, volume: number): void => {
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140, start);
  osc.frequency.exponentialRampToValueAtTime(40, start + 0.6);
  gain.gain.setValueAtTime(MASTER * volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.8);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + 0.85);
};

/** High twinkles scattered over a stretch of time. */
const shimmer = (
  ctx: AudioContext,
  at: number,
  length: number,
  count: number,
): void => {
  for (let i = 0; i < count; i += 1) {
    const when = at + (length * i) / count + Math.random() * 0.04;
    const pitch = 1568 * 2 ** (Math.floor(Math.random() * 8) / 12);
    note(ctx, pitch, when, 0.25, { wave: 'sine', volume: 0.25 });
  }
};

/**
 * The build-up while the crate shakes: ticks that start slow and come faster,
 * rising in pitch. Rare and rarer crates rumble under it; the rarest get a
 * drum roll at the end.
 */
export const playBuildUp = (tier: Tier): void => {
  const ctx = audio();
  if (ctx === undefined) return;
  const { shakeMs, ticks } = TIER_FX[tier];
  const seconds = shakeMs / 1000;
  for (let i = 0; i < ticks; i += 1) {
    const progress = i / ticks;
    // Easing in: the gaps shrink as the ticks go on.
    const at = seconds * progress ** 0.65;
    note(ctx, 520 + 480 * progress, at, 0.05, { wave: 'square', volume: 0.35 });
  }
  if (tier === 'epic' || tier === 'legendary' || tier === 'mythic') {
    noise(ctx, 0, seconds, { volume: 0.35, lowpass: 220, swell: true });
  }
  if (tier === 'legendary' || tier === 'mythic') {
    const roll = Math.min(1.2, seconds * 0.4);
    for (let t = seconds - roll; t < seconds; t += 0.055) {
      noise(ctx, t, 0.05, { volume: 0.5, lowpass: 1800 });
    }
  }
};

// Notes, in Hz.
const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;
const E6 = 1318.51;
const G6 = 1567.98;
const C7 = 2093.0;

/** The reveal, from a blip to a fanfare. */
export const playReveal = (tier: Tier): void => {
  const ctx = audio();
  if (ctx === undefined) return;
  switch (tier) {
    case 'common':
      note(ctx, 880, 0, 0.2);
      break;
    case 'uncommon':
      note(ctx, E5, 0, 0.12);
      note(ctx, C6, 0.1, 0.3);
      break;
    case 'rare':
      note(ctx, C5, 0, 0.1);
      note(ctx, E5, 0.08, 0.1);
      note(ctx, G5, 0.16, 0.1);
      note(ctx, C6, 0.24, 0.5);
      break;
    case 'epic':
      [C5, E5, G5, C6].forEach((f, i) => {
        note(ctx, f, i * 0.08, 0.12);
      });
      [C6, E6, G6].forEach((f) => {
        note(ctx, f, 0.34, 0.9, { volume: 0.5, vibrato: 4 });
      });
      shimmer(ctx, 0.35, 0.6, 6);
      break;
    case 'legendary':
      boom(ctx, 0, 0.9);
      [C5, E5, G5, C6, E6].forEach((f, i) => {
        note(ctx, f, i * 0.09, 0.14);
      });
      [C6, E6, G6, C7].forEach((f) => {
        note(ctx, f, 0.48, 1.4, { volume: 0.4, vibrato: 6 });
      });
      shimmer(ctx, 0.5, 1.2, 12);
      break;
    case 'mythic':
      boom(ctx, 0, 1);
      noise(ctx, 0, 0.5, { volume: 0.6, lowpass: 3000 });
      // A fanfare in two phrases, then a long chord that hangs.
      [G5, C6, E6].forEach((f, i) => {
        note(ctx, f, 0.1 + i * 0.12, 0.16, { wave: 'sawtooth', volume: 0.35 });
      });
      [G5, C6, E6, G6].forEach((f, i) => {
        note(ctx, f, 0.6 + i * 0.12, 0.16, { wave: 'sawtooth', volume: 0.35 });
      });
      boom(ctx, 1.1, 0.8);
      [C5, G5, C6, E6, G6, C7].forEach((f) => {
        note(ctx, f, 1.1, 2.4, { volume: 0.35, vibrato: 7 });
      });
      shimmer(ctx, 1.1, 2.2, 24);
      break;
  }
};

/** One click of the reel as a tile passes the marker. */
export const playReelTick = (): void => {
  const ctx = audio();
  if (ctx === undefined) return;
  note(ctx, 1150 + Math.random() * 120, 0, 0.035, {
    wave: 'square',
    volume: 0.22,
  });
};

/**
 * A low rumble under the reel for the rarer tiers, so a big hat feels big
 * before it lands.
 */
export const playReelRumble = (tier: Tier, ms: number): void => {
  const ctx = audio();
  if (ctx === undefined) return;
  if (tier === 'epic' || tier === 'legendary' || tier === 'mythic') {
    noise(ctx, 0, ms / 1000, { volume: 0.3, lowpass: 200, swell: true });
  }
};

/**
 * Played after the reveal for a special variant: a glittering run for Foil,
 * and for Ultraglow a rising sweep into a bright held chord.
 */
export const playVariant = (
  variant: 'normal' | 'foil' | 'ultraglow',
  after: number,
): void => {
  const ctx = audio();
  if (ctx === undefined || variant === 'normal') return;
  if (variant === 'foil') {
    [G6, C7, E6, G6, C7].forEach((f, i) => {
      note(ctx, f, after + i * 0.06, 0.2, { wave: 'sine', volume: 0.35 });
    });
    shimmer(ctx, after + 0.3, 0.6, 8);
    return;
  }
  const start = ctx.currentTime + after;
  const sweep = ctx.createOscillator();
  const gain = ctx.createGain();
  sweep.type = 'sawtooth';
  sweep.frequency.setValueAtTime(220, start);
  sweep.frequency.exponentialRampToValueAtTime(1760, start + 0.6);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(MASTER * 0.25, start + 0.5);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);
  sweep.connect(gain).connect(ctx.destination);
  sweep.start(start);
  sweep.stop(start + 0.7);
  [C6, E6, G6, C7].forEach((f) => {
    note(ctx, f, after + 0.6, 1.6, { wave: 'sine', volume: 0.35, vibrato: 9 });
  });
  shimmer(ctx, after + 0.6, 1.4, 18);
};
