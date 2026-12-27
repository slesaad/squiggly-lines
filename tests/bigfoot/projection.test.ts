import { test } from 'node:test';
import assert from 'node:assert/strict';
import { project, zoomForSpan } from '../../src/components/bigfoot/projection.ts';

const size = { width: 800, height: 400 };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`);

test('the center lands in the middle', () => {
  const p = project([10, 20], [10, 20], 3, size);
  near(p.x, 400);
  near(p.y, 200);
});

test('longitude is linear and north is up', () => {
  const p = project([90, 40], [0, 0], 1, size);
  near(p.x, 400 + 256);
  assert.ok(p.y < 200);
});

test('places across the date line use the nearest copy of the world', () => {
  near(project([170, 0], [-170, 0], 1, size).x, 400 - (20 / 360) * 1024);
});

test('the center shifts to keep the top of the world off screen', () => {
  near(project([0, 85.0511287798], [0, 80], 0, { width: 800, height: 500 }).y, 0);
});

test('zoomForSpan fits the span, unless the map is too tall', () => {
  const z = zoomForSpan(180, size);
  near(project([90, 0], [0, 0], z, size).x, 800);
  near(zoomForSpan(360, { width: 300, height: 1024 }), 1);
});
