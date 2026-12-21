import assert from 'node:assert/strict';
import test from 'node:test';
import { GIRAFFE, SLOTH, doodlesAt } from '../../src/components/sloraffe/doodles.ts';

const screens = [[1280, 800], [1920, 1080], [768, 1024], [390, 844], [375, 667], [844, 390]];

const boxes = (width: number, height: number, together: number) => {
  const { giraffe, sloth } = doodlesAt(width, height, together);
  const box = (s: typeof giraffe, [, , w, h]: readonly number[]) => ({
    left: s.x,
    top: s.y,
    right: s.x + w * s.scale,
    bottom: s.y + h * s.scale,
  });
  return { giraffe: box(giraffe, GIRAFFE), sloth: box(sloth, SLOTH) };
};

test('both doodles fit on every screen without touching', () => {
  for (const [width, height] of screens) {
    const { giraffe, sloth } = boxes(width, height, 1);
    for (const b of [giraffe, sloth]) {
      assert.ok(b.left >= 0 && b.right <= width && b.top >= 0 && b.bottom <= height, `${width}x${height}`);
    }
    assert.ok(giraffe.right <= sloth.left || giraffe.bottom <= sloth.top, `${width}x${height}`);
  }
});

test('the giraffe starts alone in the middle', () => {
  for (const [width, height] of screens) {
    const { giraffe, sloth } = boxes(width, height, 0);
    assert.ok(Math.abs((giraffe.left + giraffe.right) / 2 - width / 2) < 1e-6);
    assert.ok(sloth.left > width);
  }
});
