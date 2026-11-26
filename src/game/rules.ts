import { occupiedCells, roll } from './block';
import { TILE_RULES, allBits, bitsOf, currentTileKind, tileAt } from './tiles';
import { RHYTHM_PERIOD, type BlockState, type Direction, type GameState, type Level, type StepResult } from './types';

export function initialState(level: Level): GameState {
  return { block: level.start, broken: 0, coins: 0, tick: 0, switched: 0 };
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

function pressesButton(level: Level, block: BlockState): boolean {
  return occupiedCells(block).some((cell) => TILE_RULES[tileAt(level, cell.x, cell.z).kind].presses);
}

/** The linked teleport for a block standing on one, or null. */
export function teleportTarget(level: Level, block: BlockState): BlockState | null {
  if (block.orientation !== 'standing' || !TILE_RULES[tileAt(level, block.x, block.z).kind].teleports) return null;
  const other = level.teleports.find((cell) => cell.x !== block.x || cell.z !== block.z);
  return other ? { x: other.x, z: other.z, orientation: 'standing' } : null;
}

/**
 * One move:
 * 1. tip the block over (it always ends on cells it did not occupy before),
 * 2. the board changes: crumbling tiles it just left fall away, rhythm tiles take their next turn,
 * 3. if any part hangs over nothing, the block falls,
 * 4. a button under it flips every bridge (the block falls if its bridge flipped away),
 * 5. standing on a teleport sends it to the linked one,
 * 6. it picks up coins under it and wins if it stands in an open goal.
 */
export function step(level: Level, state: GameState, direction: Direction): StepResult {
  const rolled = roll(state.block, direction);
  const landed: GameState = {
    ...state,
    block: rolled,
    broken: state.broken | bitsOf(level.crumbles, occupiedCells(state.block)),
    tick: level.rhythm ? (state.tick + 1) % RHYTHM_PERIOD : 0,
  };
  if (!isSupported(level, landed)) return { state: landed, outcome: 'fell' };

  const pressed: GameState = pressesButton(level, rolled) ? { ...landed, switched: landed.switched ^ 1 } : landed;
  if (!isSupported(level, pressed)) return { state: pressed, outcome: 'fell' };

  const block = teleportTarget(level, rolled) ?? rolled;
  const next: GameState = { ...pressed, block, coins: state.coins | bitsOf(level.coins, occupiedCells(block)) };
  return { state: next, outcome: isWinning(level, next) ? 'won' : 'moved' };
}
