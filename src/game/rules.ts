import { occupiedCells, roll } from './block';
import { TILE_RULES, allBits, bitsOf, currentTileKind } from './tiles';
import type { Direction, GameState, Level, StepResult } from './types';

export function initialState(level: Level): GameState {
  return { block: level.start, broken: 0, coins: 0 };
}

/** Whether every part of the block rests on a tile that holds it right now. */
export function isSupported(level: Level, state: GameState): boolean {
  const standing = state.block.orientation === 'standing';
  return occupiedCells(state.block).every((cell) =>
    TILE_RULES[currentTileKind(level, state, cell.x, cell.z)].supports(standing),
  );
}

/** The goal opens once every coin has been collected. */
export function isGoalOpen(level: Level, state: GameState): boolean {
  return state.coins === allBits(level.coins.length);
}

export function isWinning(level: Level, state: GameState): boolean {
  const { block } = state;
  return (
    block.orientation === 'standing' &&
    TILE_RULES[currentTileKind(level, state, block.x, block.z)].isGoal &&
    isGoalOpen(level, state)
  );
}

/**
 * One move:
 * 1. tip the block over (it always ends on cells it did not occupy before),
 * 2. crumbling tiles it just left fall away,
 * 3. if any part hangs over nothing, the block falls,
 * 4. otherwise it picks up coins under it and wins if it stands in an open goal.
 */
export function step(level: Level, state: GameState, direction: Direction): StepResult {
  const block = roll(state.block, direction);
  const broken = state.broken | bitsOf(level.crumbles, occupiedCells(state.block));
  const landed: GameState = { block, broken, coins: state.coins };
  if (!isSupported(level, landed)) return { state: landed, outcome: 'fell' };

  const next: GameState = { ...landed, coins: state.coins | bitsOf(level.coins, occupiedCells(block)) };
  return { state: next, outcome: isWinning(level, next) ? 'won' : 'moved' };
}
