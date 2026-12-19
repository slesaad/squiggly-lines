import assert from 'node:assert/strict';
import test from 'node:test';
import { TOY_REST, advanceToy, drag, grab, release } from '../../src/components/donut-lamp/toy.ts';

test('drag spins, only a mouse tilts', () => {
  assert.ok(Math.abs(drag(grab(TOY_REST), 100, 50, false).yaw - 1.1) < 1e-9);
  assert.equal(drag(grab(TOY_REST), 100, 50, false).pitch, 0);
  assert.equal(drag(grab(TOY_REST), 0, 9999, true).pitch, 0.9);
});

test('a flick keeps spinning, then slows down', () => {
  let toy = release(drag(grab(TOY_REST), 10, 0, false), false);
  const start = toy.yaw;
  for (let i = 0; i < 30; i++) toy = advanceToy(toy, true, 1 / 60);
  assert.ok(toy.yaw > start);
  assert.ok(toy.spin < 4.5 && toy.spin > 0);
});

test('tap toggles, drag does not', () => {
  assert.equal(release(grab(TOY_REST), true).open, true);
  assert.equal(release(grab(TOY_REST), false).open, false);
});

test('scrolling on closes it and returns it to its pose', () => {
  let toy = { ...TOY_REST, yaw: 40, pitch: 0.8, pop: 1, open: true, spin: 5 };
  for (let i = 0; i < 120; i++) toy = advanceToy(toy, false, 1 / 60);
  assert.equal(toy.open, false);
  for (const key of ['yaw', 'pitch', 'pop'] as const) assert.ok(Math.abs(toy[key]) < 0.001, key);
});

test('a long pause does not fling the lamp', () => {
  assert.ok(advanceToy({ ...TOY_REST, spin: 5 }, true, 600).yaw <= 0.5);
});
