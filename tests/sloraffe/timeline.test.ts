import assert from 'node:assert/strict';
import test from 'node:test';
import { AT, beatAt, featuresAt, modelAt, picksAt, sceneAt } from '../../src/components/sloraffe/timeline.ts';

test('scenes come in order and cover the whole story', () => {
  const seen: string[] = [];
  for (let raw = 0; raw <= AT.end; raw += 0.01) if (seen.at(-1) !== sceneAt(raw)) seen.push(sceneAt(raw));
  assert.deepEqual(seen, ['bowl', 'giraffe', 'sloth', 'board', 'views', 'model', 'paint', 'photo', 'eyes']);
});

test('captions change with their scene', () => {
  assert.equal(beatAt(0), undefined);
  assert.equal(beatAt(AT.giraffe), 'giraffe');
  assert.equal(beatAt(AT.board), 'board');
  assert.equal(beatAt(AT.mash), 'sketch');
  assert.equal(beatAt(AT.mash + 0.5), 'sloraffe');
  assert.equal(beatAt(AT.zoom + 0.5), 'photo');
  assert.equal(beatAt(AT.end), 'eyes');
});

test('features are circled one at a time', () => {
  assert.equal(featuresAt(AT.giraffe, AT.giraffe), 0);
  assert.equal(featuresAt(AT.giraffe + 0.31, AT.giraffe), 1);
  assert.equal(featuresAt(AT.sloth - 0.1, AT.giraffe), 4);
  assert.equal(featuresAt(AT.board - 0.1, AT.sloth), 4);
});

test('scrolling on picks the missing notes, scrolling back returns them', () => {
  assert.deepEqual(picksAt([], 0.2, [9, 10]), []);
  assert.deepEqual(picksAt([], 0.6, [9, 10]), [9, 10]);
  assert.deepEqual(picksAt([10], 0.6, [9, 10]), [10, 9]);
  assert.deepEqual(picksAt([3, 4], 0.6, [9, 10]), [3, 4]);
});

test('the model starts as a ball and ends finished, in the pose of the drawing', () => {
  const start = modelAt(AT.body);
  assert.equal(start.body, 0);
  assert.equal(start.drawn(0), false);
  assert.equal(start.neck, 0);
  const done = modelAt(AT.paint);
  assert.equal(done.turn, 0);
  assert.equal(done.close, 0);
  assert.ok(done.drawn(1));
  for (const part of [done.body, done.pulled(1), done.neck, done.head, done.headShape, ...done.ossicones, ...done.limbs, done.branch]) {
    assert.ok(Math.abs(part - 1) < 1e-9);
  }
});

test('reduced motion keeps the model from turning', () => {
  assert.equal(modelAt(AT.spots, true).turn, 0);
});
