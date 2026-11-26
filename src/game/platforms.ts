import type { Cell, GameState, Level, Platform } from './types';

/** Longest track, so a ride stays short on screen. */
export const MAX_TRACK_LENGTH = 8;

/** Where a platform waits: the start of its track, or the far end once it has carried the block there. */
export function platformCell(platform: Platform, atFarEnd: boolean): Cell {
  const cell = atFarEnd ? platform.track[platform.track.length - 1] : platform.track[0];
  if (!cell) throw new Error('platform without a track');
  return cell;
}

/** Index of the platform waiting on (x, z) in this state, or -1. */
export function platformIndexAt(level: Level, state: GameState, x: number, z: number): number {
  return level.platforms.findIndex((platform, i) => {
    const cell = platformCell(platform, (state.ferried & (1 << i)) !== 0);
    return cell.x === x && cell.z === z;
  });
}
