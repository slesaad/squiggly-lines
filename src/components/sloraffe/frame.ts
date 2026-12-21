import { ease } from './timeline.ts';

/** A part of a page to look at, and how many screens after the page appears. */
export interface Stop {
  after: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The part of the page in view, gliding from one stop to the next. */
export function viewAt(stops: Stop[], t: number, reduced = false) {
  const i = Math.max(0, stops.findLastIndex((s) => t >= s.after));
  const to = stops[i];
  const from = stops[Math.max(0, i - 1)];
  const k = reduced ? 1 : ease((t - to.after) / 0.35);
  const mix = (key: 'x' | 'y' | 'w' | 'h') => from[key] + (to[key] - from[key]) * k;
  return { x: mix('x'), y: mix('y'), w: mix('w'), h: mix('h') };
}

export type Point = [number, number];

export interface Placement {
  scale: number;
  /** In radians. */
  angle: number;
  /** Where the middle of the matched points lands. */
  middle: Point;
}

const middleOf = (points: Point[]): Point => [
  points.reduce((sum, p) => sum + p[0], 0) / points.length,
  points.reduce((sum, p) => sum + p[1], 0) / points.length,
];

/** The turn, scale and move that best takes one set of points onto another. */
export function match(from: Point[], to: Point[]): Placement {
  const a = middleOf(from);
  const b = middleOf(to);
  let along = 0;
  let across = 0;
  let size = 0;
  from.forEach(([x, y], i) => {
    const [px, py, qx, qy] = [x - a[0], y - a[1], to[i][0] - b[0], to[i][1] - b[1]];
    along += px * qx + py * qy;
    across += px * qy - py * qx;
    size += px * px + py * py;
  });
  return { scale: Math.hypot(along, across) / size, angle: Math.atan2(across, along), middle: b };
}

/** Part of the way from one placement to another. */
export function between(from: Placement, to: Placement, k: number): Placement {
  const scale = from.scale * (to.scale / from.scale) ** k;
  // Moving at the pace the picture grows keeps the matched points from swinging away.
  const grown = to.scale - from.scale;
  const g = Math.abs(grown) > 0.01 ? (scale - from.scale) / grown : k;
  return {
    scale,
    angle: from.angle + (to.angle - from.angle) * k,
    middle: [
      from.middle[0] + (to.middle[0] - from.middle[0]) * g,
      from.middle[1] + (to.middle[1] - from.middle[1]) * g,
    ],
  };
}

/** Where a placement puts one point. */
export function place(points: Point[], at: Placement, [x, y]: Point): Point {
  const a = middleOf(points);
  const [cos, sin] = [Math.cos(at.angle) * at.scale, Math.sin(at.angle) * at.scale];
  return [
    at.middle[0] + (x - a[0]) * cos - (y - a[1]) * sin,
    at.middle[1] + (x - a[0]) * sin + (y - a[1]) * cos,
  ];
}

/** CSS for an element whose own corner is at 0, 0 and that turns around that corner. */
export function toCss(points: Point[], at: Placement) {
  const [x, y] = place(points, at, [0, 0]);
  return `translate(${x}px, ${y}px) rotate(${at.angle}rad) scale(${at.scale})`;
}
