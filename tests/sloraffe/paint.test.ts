import assert from 'node:assert/strict';
import test from 'node:test';
import { BARE, advanceCoats, wants, type Paint } from '../../src/components/sloraffe/paint.ts';
import { AT } from '../../src/components/sloraffe/timeline.ts';

const none = new Set<Paint>();

test('a tapped color goes on alone', () => {
  const green = new Set<Paint>(['green']);
  assert.ok(wants('green', AT.paint, green, false));
  assert.ok(!wants('orange', AT.paint, green, false));
});

test('scrolling on paints everything but the eyes', () => {
  const late = AT.photo - 0.1;
  for (const p of ['orange', 'brown', 'green', 'nose', 'claws'] as const) assert.ok(wants(p, late, none, false), p);
  assert.ok(!wants('eyes', AT.end, none, false));
  assert.equal(advanceCoats(BARE, AT.eyes, none, false, 0.016).orange, 1);
  assert.equal(advanceCoats(BARE, AT.eyes, none, false, 0.016).eyes, 0);
});

test('scrolling back up takes the paint off', () => {
  const painted = { ...BARE, orange: 1 };
  assert.ok(advanceCoats(painted, AT.perch, none, false, 0.05).orange < 1);
});

test('reduced motion paints at once', () => {
  assert.equal(advanceCoats(BARE, AT.eyes, none, true, 0.016, true).eyes, 1);
});
