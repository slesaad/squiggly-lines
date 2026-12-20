import assert from 'node:assert/strict';
import test from 'node:test';
import {
  frameStep,
  poseAt,
  rawFromScroll,
  sceneAt,
  scrollFromRaw,
  stepStatus,
} from '../../src/components/donut-lamp/timeline.ts';

test('holds each step so its caption can be read', () => {
  assert.equal(poseAt(-0.5).t, 0);
  assert.ok(Math.abs(poseAt(3.36).t - 3.5) < 1e-9);
  assert.equal(poseAt(3.72).t, 4);
  assert.equal(poseAt(3.99).t, 4);
  assert.equal(poseAt(20).t, 8);
});

test('reduced motion finishes a step almost at once', () => {
  assert.equal(poseAt(3.1, true).t, 4);
});

test('key poses', () => {
  const printing = poseAt(5.36);
  assert.equal(printing.printBase, 1);
  assert.ok(printing.printTop > 0 && printing.printTop < 0.2);

  const closed = poseAt(8.6);
  assert.equal(closed.gap, 0);
  assert.equal(closed.turn, 0);
  assert.equal(closed.hang, 0);
  assert.equal(closed.strip, 1);

  const wall = poseAt(10.5);
  for (const key of ['hang', 'dim', 'roomOpacity', 'roomDraw', 'roomFill', 'photoGate'] as const) {
    assert.equal(wall[key], 1, key);
  }
});

test('any scroll position gives finite values in range', () => {
  for (const raw of [-5, -2.4, -1.5, -0.5, 0, 7.9999, 8, 12, 999]) {
    for (const [key, value] of Object.entries(poseAt(raw))) {
      assert.ok(Number.isFinite(value), `${key} at ${raw}`);
      if (!['t', 'gap', 'turn'].includes(key)) {
        assert.ok(value >= 0 && value <= 1, `${key} at ${raw}`);
      }
    }
  }
});

test('scenes', () => {
  assert.deepEqual(
    [-2.4, -1.75, -1.2, -0.5, -0.1, 0, 4.5, 8.05, 8.12, 8.6, 9.4, 10.5, 12].map(sceneAt),
    ['intro', null, 'idea', null, null, 'step0', 'step4', 'step7', null, 'play', null, 'switch', 'switch'],
  );
});

test('the idea is a whole donut that unwinds to nothing before the first step', () => {
  assert.equal(poseAt(-2).size, 0);

  const idea = poseAt(-1.2);
  for (const key of ['size', 'sweep', 'tilt', 'idea'] as const) assert.equal(idea[key], 1, key);

  const unwinding = poseAt(-0.55);
  assert.ok(unwinding.sweep > 0 && unwinding.sweep < 1);
  assert.equal(unwinding.face, 1);

  for (const raw of [-0.001, 0]) {
    const { size, sweep, face, tilt, idea: glow, circle1 } = poseAt(raw);
    assert.equal(size, 1);
    for (const value of [sweep, face, tilt, glow, circle1]) assert.ok(value < 0.001, `at ${raw}`);
  }
});

test('hang it up stays unticked through the play step', () => {
  assert.equal(stepStatus(7, 8.0), 'done');
  for (const raw of [8.2, 8.9, 9.29]) assert.equal(stepStatus(8, raw), 'waiting');
  assert.equal(stepStatus(8, 9.4), 'now');
});

test('scroll conversion round-trips', () => {
  assert.ok(Math.abs(rawFromScroll(scrollFromRaw(8.7, 760), 760) - 8.7) < 1e-9);
  assert.equal(rawFromScroll(0, 760), -2.4);
});

test('every step is completely finished while its caption holds', () => {
  const finished = {
    0: ['circle1', 'circle2'],
    1: ['face'],
    2: ['sweep', 'tilt'],
    3: ['cut'],
    4: ['bits'],
    5: ['printBase', 'printTop'],
    6: ['strip'],
    7: ['snap'],
  } as const;
  for (const [step, keys] of Object.entries(finished)) {
    for (const key of keys) assert.equal(poseAt(Number(step) + 0.8)[key], 1, `${key} in step ${step}`);
  }
});

test('time away from the tab counts as one short frame', () => {
  assert.equal(frameStep(1016, 1000), 0.016);
  assert.equal(frameStep(601000, 1000), 0.1);
  assert.equal(frameStep(990, 1000), 0);
});
