import type { Direction } from '../game/types';
import { screenBasis, toScreen, type ScreenBasis, type Vec2 } from './view';

/** Shortest finger travel, in points, that counts as a swipe. */
export const MIN_SWIPE_DISTANCE = 18;

const WORLD_DIRECTIONS: readonly (readonly [Direction, { x: number; y: number; z: number }])[] = [
  ['east', { x: 1, y: 0, z: 0 }],
  ['west', { x: -1, y: 0, z: 0 }],
  ['south', { x: 0, y: 0, z: 1 }],
  ['north', { x: 0, y: 0, z: -1 }],
];

/**
 * Maps a swipe on screen (x right, y down) to the board direction whose on-screen image
 * points the most the same way, so the block always rolls where the finger went.
 */
export function directionForSwipe(
  dx: number,
  dy: number,
  basis: ScreenBasis = screenBasis(),
  minDistance: number = MIN_SWIPE_DISTANCE,
): Direction | null {
  const length = Math.hypot(dx, dy);
  if (length < minDistance) return null;
  let best: Direction | null = null;
  let bestScore = -Infinity;
  for (const [direction, world] of WORLD_DIRECTIONS) {
    const screen: Vec2 = toScreen(world, basis);
    const score = (dx * screen.x + dy * screen.y) / (length * Math.hypot(screen.x, screen.y));
    if (score > bestScore) {
      bestScore = score;
      best = direction;
    }
  }
  return best;
}
