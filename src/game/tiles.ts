import { platformIndexAt } from './platforms';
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
  /** Whether a standing block is sent to the linked tile. */
  readonly teleports: boolean;
  /** Whether resting on it flips the bridges. */
  readonly presses: boolean;
}

const solid = () => true;
const PLAIN = { supports: solid, isGoal: false, crumbles: false, teleports: false, presses: false } as const;

export const TILE_RULES: Readonly<Record<TileKind, TileRule>> = {
  empty: { ...PLAIN, char: '.', supports: () => false },
  floor: { ...PLAIN, char: '#' },
  goal: { ...PLAIN, char: 'G', isGoal: true },
  crumble: { ...PLAIN, char: 'x', crumbles: true },
  teleport: { ...PLAIN, char: 'T', teleports: true },
  rhythmA: { ...PLAIN, char: 'a' },
  rhythmB: { ...PLAIN, char: 'b' },
  button: { ...PLAIN, char: 'O', presses: true },
  bridgeOn: { ...PLAIN, char: '+' },
  bridgeOff: { ...PLAIN, char: '=' },
  track: { ...PLAIN, char: '-' },
};

const EMPTY: Tile = { kind: 'empty' };

/** Tile at (x, z) as designed; anything outside the board is empty. */
export function tileAt(level: Level, x: number, z: number): Tile {
  return level.tiles[z]?.[x] ?? EMPTY;
}

/** Whether a tile that can come and go is there in this state. Static tiles are always present. */
export function isPresent(level: Level, state: GameState, kind: TileKind, x: number, z: number): boolean {
  switch (kind) {
    case 'track':
      return platformIndexAt(level, state, x, z) >= 0;
    case 'crumble':
      return (state.broken & bitOf(level.crumbles, x, z)) === 0;
    case 'rhythmA':
      return state.tick === 0;
    case 'rhythmB':
      return state.tick === 1;
    case 'bridgeOn':
      return state.switched === 0;
    case 'bridgeOff':
      return state.switched === 1;
    default:
      return kind !== 'empty';
  }
}

/** Tile at (x, z) right now: a tile that is currently gone (fallen, out of rhythm, flipped away) is empty. */
export function currentTileKind(level: Level, state: GameState, x: number, z: number): TileKind {
  const kind = tileAt(level, x, z).kind;
  return isPresent(level, state, kind, x, z) ? kind : 'empty';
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
