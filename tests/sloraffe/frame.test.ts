import assert from 'node:assert/strict';
import test from 'node:test';
import { between, match, place, viewAt, type Point } from '../../src/components/sloraffe/frame.ts';

const stops = [
  { after: 0, x: 0, y: 0, w: 100, h: 50 },
  { after: 1, x: 40, y: 10, w: 20, h: 30 },
];

test('the page is shown whole, then moves in', () => {
  assert.deepEqual(viewAt(stops, -0.2), { x: 0, y: 0, w: 100, h: 50 });
  assert.deepEqual(viewAt(stops, 0.9), { x: 0, y: 0, w: 100, h: 50 });
  assert.deepEqual(viewAt(stops, 1.5), { x: 40, y: 10, w: 20, h: 30 });
  assert.deepEqual(viewAt(stops, 1.01, true), { x: 40, y: 10, w: 20, h: 30 });
});

const near = (a: Point, b: Point) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${a} is not ${b}`));

test('matching points land on each other', () => {
  const from: Point[] = [[10, 10], [30, 10], [20, 40]];
  // Three times as big, a quarter turn, moved.
  const to = from.map(([x, y]): Point => [200 - 3 * y, 50 + 3 * x]);
  const found = match(from, to);
  assert.ok(Math.abs(found.scale - 3) < 1e-9);
  from.forEach((p, i) => near(place(from, found, p), to[i]));
});

test('between starts and ends exactly on its two placements', () => {
  const a = { scale: 1, angle: 0, middle: [0, 0] as Point };
  const b = { scale: 4, angle: 1, middle: [90, 30] as Point };
  assert.deepEqual(between(a, b, 0), a);
  const end = between(a, b, 1);
  near(end.middle, b.middle);
  assert.ok(Math.abs(end.scale - 4) < 1e-9 && end.angle === 1);
});
