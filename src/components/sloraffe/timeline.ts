/**
 * Where everything in the story happens. `raw` is how far the reader has scrolled,
 * in screens. All of this is plain math, so scrolling back up undoes everything.
 */
export const AT = {
  board: 1,
  giraffe: 5.2,
  sloth: 8.6,
  mash: 12,
  views: 14.2,
  body: 17,
  spots: 18.1,
  head: 19.6,
  ossicones: 20.5,
  limbs: 21.4,
  perch: 22.4,
  paint: 23.3,
  photo: 25.4,
  zoom: 26.4,
  eyes: 27.7,
  end: 28.4,
};

/** Each caption stays until the next one starts. */
const BEATS = [
  ['research', AT.board],
  ['pose', AT.board + 0.8],
  ['arms', AT.board + 1.5],
  ['pieces', AT.board + 2.2],
  ['sketch', AT.board + 3],
  ['giraffe', AT.giraffe],
  ['sloth', AT.sloth],
  ['mash', AT.mash],
  ['sloraffe', AT.mash + 1.3],
  ['views', AT.views],
  ['legs', AT.views + 0.9],
  ['height', AT.views + 1.8],
  ['body', AT.body],
  ['spots', AT.spots],
  ['pull', AT.spots + 0.75],
  ['head', AT.head],
  ['ossicones', AT.ossicones],
  ['limbs', AT.limbs],
  ['perch', AT.perch],
  ['paint', AT.paint],
  ['photo', AT.photo],
  ['eyes', AT.eyes],
] as const;

export type Beat = (typeof BEATS)[number][0];

/** Scenes and captions change slightly before their mark, so they are there on arrival. */
const LEAD = 0.1;

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/** How far `raw` is between two points, 0 to 1. */
export const span = (raw: number, from: number, to: number) => clamp((raw - from) / (to - from));

export function ease(t: number) {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
}

/** Like ease, but overshoots a little before it settles. */
export function springy(t: number) {
  const c = clamp(t) - 1;
  return c === -1 ? 0 : 1 + 2.2 * c ** 3 + 1.2 * c ** 2;
}

export const rawFromScroll = (top: number, screen: number) => clamp(top / screen, 0, AT.end);
export const scrollFromRaw = (raw: number, screen: number) => raw * screen;

/** Seconds since the last frame, kept short after a pause. */
export const frameStep = (now: number, last: number) => clamp((now - last) / 1000, 0, 0.05);

export function beatAt(raw: number): Beat | undefined {
  return BEATS.findLast(([, at]) => raw >= at - LEAD)?.[0];
}

export type SceneName =
  | 'bowl'
  | 'board'
  | 'giraffe'
  | 'sloth'
  | 'mash'
  | 'views'
  | 'model'
  | 'paint'
  | 'photo'
  | 'eyes';

export function sceneAt(raw: number): SceneName {
  if (raw >= AT.eyes) return 'eyes';
  if (raw >= AT.photo) return 'photo';
  if (raw >= AT.paint - LEAD) return 'paint';
  if (raw >= AT.body - LEAD) return 'model';
  if (raw >= AT.views - LEAD) return 'views';
  if (raw >= AT.mash - LEAD) return 'mash';
  if (raw >= AT.sloth - LEAD) return 'sloth';
  if (raw >= AT.giraffe - LEAD) return 'giraffe';
  if (raw >= AT.board - LEAD) return 'board';
  return 'bowl';
}

/** How many of an animal's four features have been circled so far. */
export function featuresAt(raw: number, start: number) {
  return clamp(Math.floor((raw - start - 0.3) / 0.72) + 1, 0, 4);
}

/** Scrolling on without picking takes notes out for the reader; scrolling back returns them. */
export function picksAt(byHand: number[], raw: number, spare: number[]) {
  if (raw < 0.55) return byHand;
  return [...byHand, ...spare.filter((n) => !byHand.includes(n))].slice(0, 2);
}

/** How far the photo has turned into the model, 0 to 1. */
export const photoZoomAt = (raw: number) => span(raw, AT.zoom, AT.eyes - 0.15);

export interface ModelPose {
  /** From a plain ball (0) to the finished body (1). */
  body: number;
  /** Each spot's outline on the body, then the spot itself pulled out of it. */
  drawn: (nth: number) => boolean;
  pulled: (nth: number) => number;
  neck: number;
  head: number;
  headShape: number;
  ossicones: [number, number];
  limbs: number[];
  branch: number;
  /** Turn around the upright axis, in radians. */
  turn: number;
  /** How closely the camera follows the body alone, 0 to 1. */
  close: number;
}

/** `nth` goes from 0 for the first spot to 1 for the last. */
export function modelAt(raw: number, reduced = false): ModelPose {
  return {
    body: ease(span(raw, AT.body + 0.15, AT.body + 0.95)),
    drawn: (nth) => raw > AT.spots + nth * 0.4,
    pulled: (nth) => springy(span(raw, AT.spots + 0.75 + nth * 0.45, AT.spots + 1 + nth * 0.45)),
    neck: springy(span(raw, AT.head, AT.head + 0.3)),
    head: springy(span(raw, AT.head + 0.22, AT.head + 0.45)),
    headShape: ease(span(raw, AT.head + 0.4, AT.head + 0.8)),
    ossicones: [
      springy(span(raw, AT.ossicones + 0.1, AT.ossicones + 0.5)),
      springy(span(raw, AT.ossicones + 0.3, AT.ossicones + 0.7)),
    ],
    limbs: [0, 1, 2, 3, 4].map((i) =>
      springy(span(raw, AT.limbs + i * 0.14, AT.limbs + 0.28 + i * 0.14)),
    ),
    branch: ease(span(raw, AT.perch, AT.perch + 0.5)),
    // One slow turn while it is being built, ending in the pose of the drawing.
    turn: reduced ? 0 : (1 - ease(span(raw, AT.spots + 0.9, AT.ossicones))) * Math.PI * 2,
    close: 1 - ease(span(raw, AT.spots + 1.2, AT.head + 0.5)),
  };
}
