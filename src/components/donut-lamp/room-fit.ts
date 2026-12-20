import { ROOM } from './config.ts';
import { clamp } from './timeline.ts';

/** Where the room, its lamp and the wall switch land on screen, in pixels. */
export interface RoomFit {
  scale: number;
  x: number;
  y: number;
  lamp: { x: number; y: number; r: number };
  /** Null on upright phones, where the switch sits at the bottom of the screen instead. */
  wallSwitch: { left: number; top: number } | null;
}

/** Scales the room to cover the screen, keeping the lamp as close to its spot as the edges allow. */
export function fitRoom(width: number, height: number): RoomFit {
  const { lamp, wallSwitch } = ROOM;
  const narrow = width < 800 && height >= width;
  const scale = Math.max(width / ROOM.width, height / ROOM.height);
  const x = clamp(width * (narrow ? 0.5 : 0.6) - lamp.x * scale, width - ROOM.width * scale, 0);
  const y = clamp(height * 0.47 - lamp.y * scale, height - ROOM.height * scale, 0);
  return {
    scale,
    x,
    y,
    lamp: { x: x + lamp.x * scale, y: y + lamp.y * scale, r: lamp.r * scale },
    wallSwitch: narrow ? null : { left: x + wallSwitch.x * scale, top: y + wallSwitch.y * scale },
  };
}
