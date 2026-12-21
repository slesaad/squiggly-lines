import { AT, clamp } from './timeline.ts';

/** The colors from the drawing's palette, in the order they are on the page. */
export const PALETTE = [
  { id: 'orange', color: '#ff9d00', label: 'orange' },
  { id: 'brown', color: '#7e3b00', label: 'brown' },
  { id: 'green', color: '#84a463', label: 'green' },
  { id: 'nose', color: '#4e403c', label: 'dark brown' },
  { id: 'claws', color: '#3c3b3b', label: 'almost black' },
] as const;

export type Paint = (typeof PALETTE)[number]['id'] | 'eyes';

/** How much of each paint is on the model, 0 to 1. */
export type Coats = Record<Paint, number>;

export const BARE: Coats = { orange: 0, brown: 0, green: 0, nose: 0, claws: 0, eyes: 0 };

/** Seconds one color takes to run along the model. */
const DURATION = 1.1;

/** Whether a color belongs on the model yet: tapped, or reached by scrolling on. */
export function wants(paint: Paint, raw: number, tapped: ReadonlySet<Paint>, eyesPainted: boolean) {
  if (paint === 'eyes') return eyesPainted;
  if (raw < AT.paint - 0.1) return false;
  const nth = PALETTE.findIndex((p) => p.id === paint);
  return tapped.has(paint) || raw > AT.paint + 0.75 + nth * 0.22;
}

export function advanceCoats(
  coats: Coats,
  raw: number,
  tapped: ReadonlySet<Paint>,
  eyesPainted: boolean,
  dt: number,
  reduced = false,
): Coats {
  const step = reduced ? 1 : dt / DURATION;
  const next = { ...coats };
  for (const paint of Object.keys(coats) as Paint[]) {
    const want = wants(paint, raw, tapped, eyesPainted);
    // By the time of the photo everything but the eyes is painted, however fast the reader got there.
    next[paint] = raw >= AT.photo && paint !== 'eyes' ? 1 : clamp(coats[paint] + (want ? step : -step));
  }
  return next;
}
