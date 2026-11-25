import type { BlockState, Cell, Direction } from './types';

/** Cells the block rests on. */
export function occupiedCells(block: BlockState): Cell[] {
  const { x, z, orientation } = block;
  switch (orientation) {
    case 'standing':
      return [{ x, z }];
    case 'lyingX':
      return [{ x, z }, { x: x + 1, z }];
    case 'lyingZ':
      return [{ x, z }, { x, z: z + 1 }];
  }
}

/**
 * Tip the block over one of its bottom edges. Pure geometry: does not look at the board.
 * - standing → lies down on the two cells in the direction of travel
 * - lying, rolled along its length → stands up on the next cell
 * - lying, rolled sideways → rolls onto the two neighbouring cells
 */
export function roll(block: BlockState, direction: Direction): BlockState {
  const { x, z, orientation } = block;
  switch (orientation) {
    case 'standing':
      switch (direction) {
        case 'east':
          return { x: x + 1, z, orientation: 'lyingX' };
        case 'west':
          return { x: x - 2, z, orientation: 'lyingX' };
        case 'south':
          return { x, z: z + 1, orientation: 'lyingZ' };
        case 'north':
          return { x, z: z - 2, orientation: 'lyingZ' };
      }
    case 'lyingX':
      switch (direction) {
        case 'east':
          return { x: x + 2, z, orientation: 'standing' };
        case 'west':
          return { x: x - 1, z, orientation: 'standing' };
        case 'south':
          return { x, z: z + 1, orientation: 'lyingX' };
        case 'north':
          return { x, z: z - 1, orientation: 'lyingX' };
      }
    case 'lyingZ':
      switch (direction) {
        case 'south':
          return { x, z: z + 2, orientation: 'standing' };
        case 'north':
          return { x, z: z - 1, orientation: 'standing' };
        case 'east':
          return { x: x + 1, z, orientation: 'lyingZ' };
        case 'west':
          return { x: x - 1, z, orientation: 'lyingZ' };
      }
  }
}

export function sameBlock(a: BlockState, b: BlockState): boolean {
  return a.x === b.x && a.z === b.z && a.orientation === b.orientation;
}

export function blockKey(block: BlockState): string {
  return `${block.x},${block.z},${block.orientation}`;
}
