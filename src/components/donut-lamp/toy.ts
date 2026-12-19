import { clamp } from './timeline.ts';

/** Longest time step, in seconds, so returning to a background tab doesn't fling the lamp. */
const MAX_STEP = 0.1;

/** How the reader has turned and opened the finished lamp. */
export interface Toy {
  yaw: number;
  pitch: number;
  /** How far apart the halves are, 0 to 1. */
  pop: number;
  /** How far the lamp has moved up to make room for the buttons, 0 to 1. */
  lift: number;
  /** Spin speed, in radians per second. */
  spin: number;
  open: boolean;
  held: boolean;
}

export const TOY_REST: Toy = {
  yaw: 0,
  pitch: 0,
  pop: 0,
  lift: 0,
  spin: 0,
  open: false,
  held: false,
};

export function grab(toy: Toy): Toy {
  return { ...toy, held: true, spin: 0 };
}

export function drag(toy: Toy, dx: number, dy: number, canTilt: boolean): Toy {
  return {
    ...toy,
    yaw: toy.yaw + dx * 0.011,
    spin: dx * 0.45,
    pitch: canTilt ? clamp(toy.pitch + dy * 0.008, -0.75, 0.9) : toy.pitch,
  };
}

export function release(toy: Toy, tapped: boolean): Toy {
  return { ...toy, held: false, open: tapped ? !toy.open : toy.open };
}

export function advanceToy(toy: Toy, playing: boolean, dt: number): Toy {
  const step = Math.min(dt, MAX_STEP);
  const toward = (value: number, target: number, rate: number) =>
    value + (target - value) * (1 - Math.exp(-rate * step));
  const next = { ...toy };
  if (!playing) {
    const settle = Math.exp(-7 * step);
    next.open = false;
    next.held = false;
    next.spin = 0;
    // Unwind the short way round, however many turns the lamp has made.
    next.yaw = Math.atan2(Math.sin(toy.yaw), Math.cos(toy.yaw)) * settle;
    next.pitch = toy.pitch * settle;
  } else if (!toy.held) {
    next.yaw = toy.yaw + toy.spin * step;
    next.spin = toy.spin * Math.exp(-2.2 * step);
  }
  next.pop = toward(toy.pop, next.open ? 1 : 0, 9);
  next.lift = toward(toy.lift, playing ? 1 : 0, 5);
  return next;
}
