import { parseLevelOrThrow } from '../parser';
import type { BlockState, GameState, Level } from '../types';

/** Builds a level from ASCII rows for tests. */
export function level(rows: string[], minMoves = 1): Level {
  return parseLevelOrThrow({ id: 'test', rows, minMoves });
}

/** A game state with the block at `block` and an untouched board. */
export function at(block: BlockState): GameState {
  return { block, broken: 0, coins: 0, tick: 0, switched: 0, ferried: 0 };
}
