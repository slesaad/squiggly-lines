import { END, clamp, ease } from './timeline.ts';

/** Longest time step, in seconds, so returning to a background tab doesn't skip ahead. */
const MAX_STEP = 0.1;
/** Where the switch section begins. */
const SWITCH_START = 10.5;
/** How far above the furthest point reached scrolling must go to switch the lamp off. */
const BACK_OFF = 0.3;
/** Seconds the lamp glows in the drawing before the photo starts to appear. */
const GLOW_FIRST = 1.5;

/** The wall switch and what follows from it. `lit` and `shown` run 0 to 1. */
export interface Power {
  on: boolean;
  /** Seconds since switching on. */
  held: number;
  lit: number;
  /** How much of the photo has appeared. */
  shown: number;
  /** Furthest scroll position reached since switching on. */
  peak: number;
}

export const POWER_OFF: Power = { on: false, held: 0, lit: 0, shown: 0, peak: 0 };

export function flip(power: Power): Power {
  return { ...power, on: !power.on, held: 0, peak: 0 };
}

export function advancePower(power: Power, raw: number, dt: number, reduced = false): Power {
  const step = Math.min(dt, MAX_STEP);
  let { on, peak } = power;
  if (on) {
    // Scrolling past the pinned stage doesn't count, so coming back from the
    // closing line still finds the lamp on.
    peak = Math.max(peak, Math.min(raw, END));
    if (raw < SWITCH_START || raw < peak - BACK_OFF) on = false;
  }
  const held = on ? power.held + step : 0;
  const fade = held > GLOW_FIRST ? step / (reduced ? 0.6 : 4.5) : -step / 0.6;
  return {
    on,
    peak,
    held,
    lit: clamp(power.lit + (on ? step : -step) * 2.2),
    shown: clamp(power.shown + fade),
  };
}

/** Brightness of the lamp and its light on the wall, flickering as it warms up. */
export function glowAt(lit: number, now: number, still: boolean): number {
  const flicker = lit > 0 && lit < 1 && !still ? 0.75 + 0.25 * Math.sin(now / 28) : 1;
  return ease(lit) * flicker;
}
