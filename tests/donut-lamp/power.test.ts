import assert from 'node:assert/strict';
import test from 'node:test';
import { POWER_OFF, advancePower, flip, glowAt, type Power } from '../../src/components/donut-lamp/power.ts';

function run(power: Power, raw: number, seconds: number, reduced = false): Power {
  for (let i = 0; i < Math.round(seconds * 60); i++) power = advancePower(power, raw, 1 / 60, reduced);
  return power;
}

test('glow first, then the photo', () => {
  const on = flip(POWER_OFF);
  assert.equal(run(on, 11, 1).lit, 1);
  assert.equal(run(on, 11, 1).shown, 0);
  assert.equal(run(on, 11, 6.5).shown, 1);
});

test('reduced motion shows the photo in under a second', () => {
  assert.equal(run(flip(POWER_OFF), 11, 2.4, true).shown, 1);
});

test('flipping it off by hand clears the photo', () => {
  const off = run(flip(run(flip(POWER_OFF), 11, 7)), 11, 0.7);
  assert.equal(off.on, false);
  assert.equal(off.shown, 0);
  assert.equal(off.lit, 0);
});

test('scrolling up turns it off and the drawing returns', () => {
  const lit = run(flip(POWER_OFF), 11, 7);
  assert.equal(run(lit, 10.8, 0.1).on, true);
  const off = run(lit, 10.6, 0.7);
  assert.equal(off.on, false);
  assert.equal(off.shown, 0);
  assert.equal(run(flip(off), 10.6, 7).shown, 1);
});

test('the closing line keeps it on', () => {
  const past = run(run(flip(POWER_OFF), 11, 7), 12.8, 1);
  assert.equal(past.on, true);
  assert.equal(run(past, 11.8, 0.5).shown, 1);
});

test('jumping to the top turns it off', () => {
  assert.equal(advancePower(run(flip(POWER_OFF), 11, 7), -0.8, 1 / 60).on, false);
});

test('a long pause counts as one short frame', () => {
  const next = advancePower(run(flip(POWER_OFF), 11, 1.6), 11, 600);
  assert.ok(next.shown < 0.1);
});

test('the glow flickers while warming up, then holds steady', () => {
  assert.equal(glowAt(0, 100, false), 0);
  assert.equal(glowAt(1, 100, false), 1);
  assert.notEqual(glowAt(0.5, 0, false), glowAt(0.5, 44, false));
  assert.equal(glowAt(0.5, 0, true), glowAt(0.5, 44, true));
});
