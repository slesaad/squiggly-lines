import { LAMP } from './config.ts';

/** Screens of scrolling per step. */
export const STEP_SCREENS = 1.25;
/** Steps' worth of scrolling spent on the title and the idea before the first step. */
export const INTRO = 2.4;
/** Where the pinned stage ends. */
export const END = 12;

const STEPS = 8;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const ease = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};

/** Longest step, in seconds, that anything moves in one frame. */
export const MAX_STEP = 0.1;

/** Seconds between two frames, so time spent in another tab doesn't make things jump. */
export function frameStep(now: number, last: number): number {
  return clamp((now - last) / 1000, 0, MAX_STEP);
}

/** Scroll position counted in steps: 0 is the start of the first step. */
export function rawFromScroll(scrollTop: number, stageHeight: number): number {
  return scrollTop / (stageHeight * STEP_SCREENS) - INTRO;
}

export function scrollFromRaw(raw: number, stageHeight: number): number {
  return (raw + INTRO) * stageHeight * STEP_SCREENS;
}

/** Everything that depends only on the scroll position. Most values run 0 to 1. */
export interface Pose {
  /** Build progress, 0 to 8; whole numbers are finished steps. */
  t: number;
  /** Size of the whole lamp; it grows in as the idea. */
  size: number;
  /** Glow of the idea: the finished donut, imagined before it is built. */
  idea: number;
  circle1: number;
  circle2: number;
  face: number;
  sweep: number;
  tilt: number;
  cut: number;
  bits: number;
  printBase: number;
  printTop: number;
  strip: number;
  snap: number;
  /** Distance between the halves, in scene units. */
  gap: number;
  /** Turn around the axis, in radians. */
  turn: number;
  hang: number;
  dim: number;
  roomOpacity: number;
  roomDraw: number;
  roomFill: number;
  photoGate: number;
}

export function poseAt(raw: number, reduced = false): Pose {
  const r = clamp(raw, 0, STEPS);
  const step = Math.floor(Math.min(r, STEPS - 0.001));
  // Each step moves early in its scroll, then holds so its caption can be read.
  const t = step + clamp((r - step) / (reduced ? 0.1 : 0.72));
  const cut = ease((t - 3) * 1.3);
  const snap = ease((t - 7) * 1.4);
  // The idea unwinds back to nothing, so the first step starts on empty paper.
  const unwound = ease((raw + 0.8) / 0.5);
  const dreaming = raw < 0;
  return {
    t,
    size: dreaming ? ease((raw + 1.85) / 0.45) : 1,
    idea: dreaming ? 1 - unwound : 0,
    circle1: ease(t * 2),
    circle2: ease(t * 2 - 1),
    face: dreaming ? 1 - ease((raw + 0.3) / 0.2) : ease((t - 1) * 1.5),
    sweep: dreaming ? 1 - unwound : ease(t - 2),
    tilt: dreaming ? 1 - ease((raw + 0.75) / 0.6) : ease((t - 1.4) / 0.9),
    cut,
    bits: ease(t - 4),
    printBase: clamp((t - 5) / 0.4),
    printTop: clamp((t - 5.45) / 0.54),
    strip: ease((t - 6) * 1.15),
    snap,
    gap: (cut - snap) * (0.82 + 0.2 * ease((t - 4) * 2)),
    turn: (ease((t - 4) * 1.6) - snap) * 1.4,
    hang: ease((raw - 9.35) / 0.95),
    dim: ease((raw - 9.35) / 0.6),
    roomOpacity: clamp((raw - 9.5) * 4),
    roomDraw: ease((raw - 9.55) / 0.85),
    roomFill: ease((raw - 9.7) / 0.5),
    photoGate: clamp((raw - 10.2) * 4),
  };
}

type StepScene = 'step0' | 'step1' | 'step2' | 'step3' | 'step4' | 'step5' | 'step6' | 'step7';
export type SceneName = 'intro' | 'idea' | StepScene | 'play' | 'switch' | null;

/** Which caption is on screen, or null in the pauses between them. */
export function sceneAt(raw: number): SceneName {
  if (raw < -1.85) return 'intro';
  if (raw < 0) return raw >= -1.6 && raw < -0.75 ? 'idea' : null;
  if (raw < 8.1) return `step${Math.min(Math.floor(raw), 7)}` as StepScene;
  if (raw >= 8.15 && raw < 9.3) return 'play';
  return raw >= 10.5 ? 'switch' : null;
}

export type StepStatus = 'waiting' | 'now' | 'done';

/** State of an entry in the step list; entry 8 is "hang it up". */
export function stepStatus(n: number, raw: number): StepStatus {
  const [start, end] = n < STEPS ? [n, n + 0.9] : [9.35, 10.3];
  if (raw < start) return 'waiting';
  return raw < end ? 'now' : 'done';
}

export function listVisible(raw: number): boolean {
  return raw >= 0 && raw <= 9.45;
}
