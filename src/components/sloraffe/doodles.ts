import type { Point } from './frame.ts';
import { ease } from './timeline.ts';

/** Where a doodle is on the screen: its corner, and pixels per unit of its viewBox. */
export interface Spot {
  x: number;
  y: number;
  scale: number;
}

/** The viewBoxes of the two doodles: x, y, width, height. */
export const GIRAFFE = [-40, 0, 480, 510] as const;
export const SLOTH = [-20, 0, 540, 420] as const;

const GAP = 24;

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * The giraffe alone in the middle (0), then making room for the sloth that slides in from
 * the right (1). They stand side by side, or one above the other on a tall screen.
 */
export function doodlesAt(width: number, height: number, together: number): { giraffe: Spot; sloth: Spot } {
  const k = ease(together);
  // Clear of the back link above and the captions below.
  const low = height <= 520 && width > height;
  const [top, bottom] = low ? [14, 62] : [56, 140];
  const wide = Math.min(width - 24, 1240);
  const tall = height - top - bottom;
  const middle: Point = [width / 2, top + tall / 2];
  const [, , gw, gh] = GIRAFFE;
  const [, , sw, sh] = SLOTH;

  const alone = Math.min(wide / gw, tall / gh, 1.25);
  const stacked = height > width;
  const shared = stacked
    ? Math.min(wide / sw, (tall - GAP) / (gh + sh))
    : Math.min((wide - GAP) / (gw + sw), tall / gh);
  // Together they take up this much, around the middle of the screen.
  const [w, h] = stacked
    ? [sw * shared, (gh + sh) * shared + GAP]
    : [(gw + sw) * shared + GAP, gh * shared];
  const [left, up] = [middle[0] - w / 2, middle[1] - h / 2];

  const scale = lerp(alone, shared, k);
  const giraffeMiddle: Point = stacked
    ? [middle[0], up + (gh * shared) / 2]
    : [left + (gw * shared) / 2, middle[1]];
  const slothX = stacked ? left : left + gw * shared + GAP;
  return {
    giraffe: {
      x: lerp(middle[0], giraffeMiddle[0], k) - (gw * scale) / 2,
      y: lerp(middle[1], giraffeMiddle[1], k) - (gh * scale) / 2,
      scale,
    },
    sloth: {
      x: lerp(width + GAP, slothX, k),
      y: stacked ? up + gh * shared + GAP : middle[1] - (sh * shared) / 2,
      scale: shared,
    },
  };
}
