import type { Cell, Level } from '../game/types';

/** Timing and easing for scene animations. Pure math, so it can be tested without a renderer. */

export const INTRO_PIECE_SECONDS = 0.42;
export const INTRO_STAGGER_SECONDS = 0.035;
export const DROP_SECONDS = 0.38;
export const DROP_HEIGHT = 6;
export const SQUASH_SECONDS = 0.22;
export const RIPPLE_SECONDS = 0.55;
export const RIPPLE_STAGGER_SECONDS = 0.05;
export const RIPPLE_HEIGHT = 0.22;
export const RESTORE_SECONDS = 0.25;

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}

export function easeOutCubic(t: number): number {
  return 1 - (1 - clamp01(t)) ** 3;
}

export function easeInQuad(t: number): number {
  const x = clamp01(t);
  return x * x;
}

const distance = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);

/** Board pieces appear as a wave spreading from the start cell. */
export function introDelay(cell: Cell, level: Level): number {
  return distance(cell, { x: level.start.x, z: level.start.z }) * INTRO_STAGGER_SECONDS;
}

/** Seconds until the whole board has appeared. */
export function introDuration(level: Level): number {
  let farthest = 0;
  level.tiles.forEach((row, z) =>
    row.forEach((tile, x) => {
      if (tile.kind !== 'empty') farthest = Math.max(farthest, introDelay({ x, z }, level));
    }),
  );
  return farthest + INTRO_PIECE_SECONDS;
}

/** Scale of a piece `t` seconds after its own appearance began: 0 before, overshoots a little, settles at 1. */
export function popScale(t: number, seconds: number = INTRO_PIECE_SECONDS): number {
  if (t <= 0) return 0;
  return easeOutBack(t / seconds);
}

/** Height offset of the falling block `t` seconds after its drop began (null = not visible yet). */
export function dropOffset(t: number): number | null {
  if (t < 0) return null;
  return DROP_HEIGHT * (1 - easeInQuad(t / DROP_SECONDS));
}

/** Vertical squash factor after a landing `t` seconds ago: dips below 1 and springs back. */
export function squash(t: number, strength = 0.12): number {
  if (t < 0 || t >= SQUASH_SECONDS) return 1;
  const x = t / SQUASH_SECONDS;
  return 1 - strength * Math.sin(Math.PI * x) * (1 - x);
}

/** Celebration wave from the goal: height offset of a tile `t` seconds after the wave reached it. */
export function rippleOffset(t: number): number {
  if (t <= 0 || t >= RIPPLE_SECONDS) return 0;
  return RIPPLE_HEIGHT * Math.sin((Math.PI * t) / RIPPLE_SECONDS);
}

export function rippleDelay(cell: Cell, goal: Cell): number {
  return distance(cell, goal) * RIPPLE_STAGGER_SECONDS;
}

/** Stable pseudo-random number in [0, 1) for a cell, so decorations look the same every time. */
export function cellRandom(x: number, z: number, salt = 0): number {
  let h = (x * 374761393 + z * 668265263 + salt * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
