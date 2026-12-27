// Where a coordinate lands on screen in the bigfoot map, which lives in a
// cross-origin iframe and so can't be asked. MapLibre uses Web Mercator with a
// world 512px wide at zoom 0.
const TILE = 512;

export type LngLat = [number, number];
export type Size = { width: number; height: number };

const mercatorX = (lng: number) => (lng + 180) / 360;
const mercatorY = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};

// MapLibre never zooms out so far that the world is shorter than the map.
const minZoom = (size: Size) => Math.log2(size.height / TILE);

// The zoom at which `spanLng` degrees of longitude fill the map's width.
export function zoomForSpan(spanLng: number, size: Size): number {
  return Math.max(Math.log2((size.width * 360) / (spanLng * TILE)), minZoom(size));
}

export function project(at: LngLat, center: LngLat, zoom: number, size: Size) {
  const world = TILE * 2 ** Math.max(zoom, minZoom(size));
  // The world repeats sideways, so take the copy nearest the center.
  let dx = mercatorX(at[0]) - mercatorX(center[0]);
  dx -= Math.round(dx);
  // MapLibre shifts the center to keep the poles' edges off screen.
  const half = size.height / 2;
  const centerY = Math.min(Math.max(mercatorY(center[1]) * world, half), world - half);
  return {
    x: size.width / 2 + dx * world,
    y: half + mercatorY(at[1]) * world - centerY,
  };
}
