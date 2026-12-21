import { ease } from './timeline.ts';

/** The part of a page in view. */
export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A part of a page to look at, from this far into the story on. */
export interface Stop extends View {
  at: number;
}

export const stopAt = (stops: Stop[], raw: number) => stops.findLast((s) => raw >= s.at) ?? stops[0];

const mix = (a: View, b: View, k: number): View => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  w: a.w + (b.w - a.w) * k,
  h: a.h + (b.h - a.h) * k,
});

const holds = (a: View, b: View) =>
  a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h;

/** Everything in both views, in a shape between the two. */
function around(a: View, b: View): View {
  const [left, top] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
  const [wide, tall] = [Math.max(a.x + a.w, b.x + b.w) - left, Math.max(a.y + a.h, b.y + b.h) - top];
  const shape = (a.w / a.h + b.w / b.h) / 2;
  const [w, h] = [Math.max(wide, tall * shape), Math.max(tall, wide / shape)];
  return { x: left - (w - wide) / 2, y: top - (h - tall) / 2, w, h };
}

/** Part of the way from one view to another, stepping back on the way between two separate parts. */
export function glide(from: View, to: View, t: number): View {
  if (t >= 1) return to;
  const k = ease(t);
  const straight = mix(from, to, k);
  if (holds(from, to) || holds(to, from)) return straight;
  return mix(straight, around(from, to), 0.5 * Math.sin(k * Math.PI));
}

/** Every class page is on one sheet of paper, taped here on the screen and a little askew. */
export const SHEET = { x: 0.5, y: 0.42, tilt: -0.8 };

/** Pixels per unit of the page, so that the part in view fills the sheet. */
export const sheetScale = (view: View, width: number, height: number) =>
  Math.min(Math.min(width * 0.86, 1040) / view.w, (height * 0.62) / view.h);

/** Where a point of the page is on the screen. */
export function onSheet([x, y]: Point, view: View, width: number, height: number): Point {
  const scale = sheetScale(view, width, height);
  const [dx, dy] = [(x - view.x - view.w / 2) * scale, (y - view.y - view.h / 2) * scale];
  const angle = (SHEET.tilt * Math.PI) / 180;
  return [
    width * SHEET.x + dx * Math.cos(angle) - dy * Math.sin(angle),
    height * SHEET.y + dx * Math.sin(angle) + dy * Math.cos(angle),
  ];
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
