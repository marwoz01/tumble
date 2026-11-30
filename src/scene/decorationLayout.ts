import { createRandom } from '../game/random';
import type { Level } from '../game/types';

/**
 * Where the biome decorations go around a board. Plain math (no three), so it is testable.
 *
 * Every decoration stands on its own little floating slab in a ring around the board, never on a cell of the
 * level (tiles, tracks). The camera looks from +x/+z, so a tall decoration could hide the board when it stands
 * in front of it: tall ones only go where nothing of the board is behind them; low ones may go anywhere.
 * The camera fits the board's width to the screen, so decorations stay within that width (screen x follows x − z):
 * the ones behind the board show above it, the ones in front below it.
 */

/** Most decorations per board, so weak phones keep up. */
export const MAX_TALL = 7;
export const MAX_SMALL = 9;
/** The ring around the board: at least this far from every cell of the level (Chebyshev distance)… */
const MIN_GAP = 1;
/** …and at most this far from the nearest one. */
const MAX_GAP = 3;
/** Cells checked behind a tall decoration (towards −x/−z, away from the camera). */
const SHADOW_REACH = 3;

export interface Footprint {
  readonly width: number;
  readonly depth: number;
  readonly occupied: (x: number, z: number) => boolean;
  readonly seed: number;
}

export interface Placement {
  readonly x: number;
  readonly z: number;
  readonly tall: boolean;
  /** Which of the biome's tall (or small) kinds stands here. */
  readonly variant: number;
  readonly scale: number;
  /** Rotation around the vertical axis, in radians. */
  readonly turn: number;
}

/** FNV-1a of a string: a stable seed from a level id. */
export function seedOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

export function levelFootprint(level: Level): Footprint {
  return {
    width: level.width,
    depth: level.depth,
    occupied: (x, z) => level.tiles[z]?.[x] !== undefined && level.tiles[z]?.[x]?.kind !== 'empty',
    seed: seedOf(level.id),
  };
}

/** A plain square of occupied cells (the island on the home screen). */
export function squareFootprint(size: number, seed: number): Footprint {
  return { width: size, depth: size, occupied: (x, z) => x >= 0 && z >= 0 && x < size && z < size, seed };
}

export function layoutDecorations(footprint: Footprint, kinds: { readonly tall: number; readonly small: number }): Placement[] {
  const { width, depth, occupied } = footprint;
  const random = createRandom(footprint.seed);
  const near = (x: number, z: number, reach: number) => {
    for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) if (occupied(x + dx, z + dz)) return true;
    return false;
  };
  const hidesBoard = (x: number, z: number) => {
    for (let a = 0; a <= SHADOW_REACH; a++) {
      for (let b = 0; b <= SHADOW_REACH; b++) if ((a > 0 || b > 0) && occupied(x - a, z - b)) return true;
    }
    return false;
  };

  // The board's extent across the screen.
  let left = Infinity;
  let right = -Infinity;
  for (let z = 0; z < depth; z++) {
    for (let x = 0; x < width; x++) {
      if (!occupied(x, z)) continue;
      left = Math.min(left, x - z);
      right = Math.max(right, x - z);
    }
  }

  const candidates: { x: number; z: number; order: number }[] = [];
  for (let z = -MAX_GAP; z < depth + MAX_GAP; z++) {
    for (let x = -MAX_GAP; x < width + MAX_GAP; x++) {
      if (near(x, z, MIN_GAP) || !near(x, z, MAX_GAP)) continue;
      if (x - z < left || x - z > right) continue;
      candidates.push({ x, z, order: random() });
    }
  }
  candidates.sort((a, b) => a.order - b.order);

  const placed: Placement[] = [];
  const clear = (x: number, z: number) => placed.every((p) => Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) >= 2);
  let tall = 0;
  let small = 0;
  for (const { x, z } of candidates) {
    if (!clear(x, z)) continue;
    const canBeTall = kinds.tall > 0 && tall < MAX_TALL && !hidesBoard(x, z);
    if (canBeTall) {
      tall++;
      placed.push({ x, z, tall: true, variant: Math.floor(random() * kinds.tall), scale: 0.85 + random() * 0.35, turn: random() * Math.PI * 2 });
    } else if (kinds.small > 0 && small < MAX_SMALL) {
      small++;
      placed.push({ x, z, tall: false, variant: Math.floor(random() * kinds.small), scale: 0.8 + random() * 0.4, turn: random() * Math.PI * 2 });
    }
    if (tall >= MAX_TALL && small >= MAX_SMALL) break;
  }
  return placed;
}
