import type { Cell, GameState, Level, Tile, TileKind } from './types';

/** How a tile kind behaves. Adding a kind = adding an entry here. */
export interface TileRule {
  /** Character used in ASCII level files. */
  readonly char: string;
  /** Whether this tile holds up a block part resting on it. */
  readonly supports: (standing: boolean) => boolean;
  /** Whether a standing block on this tile wins the level (when the goal is open). */
  readonly isGoal: boolean;
  /** Whether the tile falls away once the block has left it. */
  readonly crumbles: boolean;
}

export const TILE_RULES: Readonly<Record<TileKind, TileRule>> = {
  empty: { char: '.', supports: () => false, isGoal: false, crumbles: false },
  floor: { char: '#', supports: () => true, isGoal: false, crumbles: false },
  goal: { char: 'G', supports: () => true, isGoal: true, crumbles: false },
  crumble: { char: 'x', supports: () => true, isGoal: false, crumbles: true },
};

const EMPTY: Tile = { kind: 'empty' };

/** Tile at (x, z) as designed; anything outside the board is empty. */
export function tileAt(level: Level, x: number, z: number): Tile {
  return level.tiles[z]?.[x] ?? EMPTY;
}

/** Tile at (x, z) right now: a crumbling tile that has fallen is empty. */
export function currentTileKind(level: Level, state: GameState, x: number, z: number): TileKind {
  const kind = tileAt(level, x, z).kind;
  if (kind === 'crumble' && (state.broken & bitOf(level.crumbles, x, z)) !== 0) return 'empty';
  return kind;
}

export function tileKindForChar(char: string): TileKind | undefined {
  const kinds = Object.keys(TILE_RULES) as TileKind[];
  return kinds.find((kind) => TILE_RULES[kind].char === char);
}

/** Bit for the cell in a list of tracked cells (crumbles or coins), or 0 if it is not in the list. */
export function bitOf(cells: readonly Cell[], x: number, z: number): number {
  const index = cells.findIndex((cell) => cell.x === x && cell.z === z);
  return index < 0 ? 0 : 1 << index;
}

/** Bits for every listed cell in `occupied`. */
export function bitsOf(cells: readonly Cell[], occupied: readonly Cell[]): number {
  let bits = 0;
  for (const cell of occupied) bits |= bitOf(cells, cell.x, cell.z);
  return bits;
}

export function allBits(count: number): number {
  return count === 0 ? 0 : (1 << count) - 1;
}
