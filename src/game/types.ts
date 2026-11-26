/**
 * Core game types. Pure TypeScript: no React, no three.
 *
 * Board coordinates: `x` grows to the east (ASCII column), `z` grows to the south (ASCII row).
 */

export type Direction = 'north' | 'south' | 'east' | 'west';

export const DIRECTIONS: readonly Direction[] = ['north', 'south', 'east', 'west'];

/** standing: occupies 1 cell. lyingX: 2 cells along x. lyingZ: 2 cells along z. */
export type Orientation = 'standing' | 'lyingX' | 'lyingZ';

export interface Cell {
  readonly x: number;
  readonly z: number;
}

/** (x, z) is the occupied cell with the smallest coordinates. */
export interface BlockState {
  readonly x: number;
  readonly z: number;
  readonly orientation: Orientation;
}

/**
 * Tile kinds. To add a new kind (ice, switch, teleport...), add it here and give it a rule
 * in `tiles.ts`; the compiler then points at every place that must handle it.
 */
export type TileKind =
  | 'empty'
  | 'floor'
  | 'goal'
  | 'crumble'
  | 'teleport'
  /** Rhythm tiles: solid on even turns (A) or odd turns (B), counting from the start. */
  | 'rhythmA'
  | 'rhythmB'
  | 'button'
  /** Bridges flip every time a button is pressed: one kind starts solid, the other starts open. */
  | 'bridgeOn'
  | 'bridgeOff'
  /** Rail for a moving platform: empty except where the platform is right now. */
  | 'track';

export interface Tile {
  readonly kind: TileKind;
}

/** Rhythm tiles alternate every move. */
export const RHYTHM_PERIOD = 2;

/**
 * A one-tile ferry on a straight track. It waits at one end; a block that stands on it
 * is carried to the other end, where the ferry waits again.
 */
export interface Platform {
  /** Track cells in order; the ferry starts at `track[0]`. */
  readonly track: readonly Cell[];
}

/** Most special items per level: board changes are stored as bits in a 32-bit number. */
export const MAX_TRACKED_ITEMS = 30;

export interface Level {
  readonly id: string;
  /** Number of columns (x). */
  readonly width: number;
  /** Number of rows (z). */
  readonly depth: number;
  /** tiles[z][x] */
  readonly tiles: readonly (readonly Tile[])[];
  readonly start: BlockState;
  readonly goal: Cell;
  /** Crumbling tiles; the index of a cell is its bit in `GameState.broken`. */
  readonly crumbles: readonly Cell[];
  /** Coins; the index of a cell is its bit in `GameState.coins`. All must be collected to open the goal. */
  readonly coins: readonly Cell[];
  /** Either empty or one linked pair: standing on one moves the block onto the other. */
  readonly teleports: readonly Cell[];
  /** Whether the level has rhythm tiles, so turns must be counted. */
  readonly rhythm: boolean;
  readonly buttons: readonly Cell[];
  readonly bridges: readonly Cell[];
  /** Moving platforms; the index of one is its bit in `GameState.ferried`. */
  readonly platforms: readonly Platform[];
  /** Minimum number of moves, computed by the solver and stored with the level. */
  readonly minMoves: number;
}

/** Everything that can change during play. Plain data, cheap to copy and to use as a solver key. */
export interface GameState {
  readonly block: BlockState;
  /** Bit i set: crumbling tile `level.crumbles[i]` has fallen away. */
  readonly broken: number;
  /** Bit i set: coin `level.coins[i]` has been collected. */
  readonly coins: number;
  /** Turn parity for rhythm tiles (always 0 in levels without them). */
  readonly tick: number;
  /** 1 after an odd number of button presses: every bridge is flipped. */
  readonly switched: number;
  /** Bit i set: platform `level.platforms[i]` waits at the far end of its track. */
  readonly ferried: number;
}

export type StepOutcome = 'moved' | 'fell' | 'won';

export interface StepResult {
  readonly state: GameState;
  readonly outcome: StepOutcome;
  /** Where the roll itself ended, before a teleport or a platform moved the block on. */
  readonly rolled: BlockState;
  readonly teleported: boolean;
  /** A platform carried the block to the other end of its track. */
  readonly carried: boolean;
}
