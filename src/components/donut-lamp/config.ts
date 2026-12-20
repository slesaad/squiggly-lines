/** Lamp dimensions in scene units, measured from the printed parts (1 mm = 0.012936). */
export const LAMP = {
  /** Distance from the axis to the center of the tube. */
  ring: 0.97,
  outer: 0.647,
  inner: 0.59,
  /** Height of the cut between base and top, measured from the tube's center. */
  cut: -0.293,
  magnetRadius: 1.434,
  /** Where the cable hole sits around the tube's cross-section, in radians. */
  cableHoleAngle: -1.02,
  keyholeRadius: 0.889,
  stripRadius: 1.1,
};

export const COLORS = {
  doodle: 0xff7d1f,
  base: 0xb15533,
  top: 0xff8a3c,
  ink: 0x1d1a18,
  /** Lines drawn on bare dark paper, where the ink would not show. */
  sketchDark: 0xc4562a,
  strip: 0x1b1a19,
  led: 0xe9d9a6,
};

/**
 * The photo of the room. The drawing is traced over it, so everything here is in
 * the drawing's 1400 x 1050 space. A replacement photo taken from the same spot
 * only needs these values changed; from another spot the drawing must be retraced.
 */
export const ROOM = {
  width: 1400,
  height: 1050,
  image: 'images/donut-lamp/room-evening.webp',
  lamp: { x: 855, y: 507, r: 47.5 },
  /** The part of the photo the lamp reveals. */
  patch: { x: 745, y: 462, rx: 500, ry: 365 },
  wallSwitch: { x: 1105, y: 400 },
};
