import assert from 'node:assert/strict';
import test from 'node:test';
import { between, match, place, glide, stopAt, type Point } from '../../src/components/sloraffe/frame.ts';

const whole = { at: 1, x: 0, y: 0, w: 100, h: 50 };
const left = { at: 2, x: 5, y: 10, w: 20, h: 30 };
const right = { at: 3, x: 70, y: 10, w: 20, h: 30 };

test('scrolling picks what to look at', () => {
  const stops = [whole, left, right];
  assert.equal(stopAt(stops, 0), whole);
  assert.equal(stopAt(stops, 1.9), whole);
  assert.equal(stopAt(stops, 2), left);
  assert.equal(stopAt(stops, 9), right);
});

test('a glide starts and ends on its two views', () => {
  const { at: _, ...start } = left;
  assert.deepEqual(glide(left, right, 0), start);
  assert.equal(glide(left, right, 1), right);
});

test('a glide moves straight in, but steps back between separate parts', () => {
  for (let t = 0; t <= 1; t += 0.1) assert.ok(glide(whole, left, t).w <= whole.w);
  const halfway = glide(left, right, 0.5);
  assert.ok(halfway.w > left.w && halfway.h > left.h);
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
