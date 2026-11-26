import { occupiedCells, roll } from './block';
import { TILE_RULES, allBits, bitsOf, currentTileKind, tileAt } from './tiles';
import { platformCell, platformIndexAt } from './platforms';
import { RHYTHM_PERIOD, type BlockState, type Direction, type GameState, type Level, type StepResult } from './types';

export function initialState(level: Level): GameState {
  return { block: level.start, broken: 0, coins: 0, tick: 0, switched: 0, ferried: 0 };
}

/** Whether every part of the block rests on a tile that holds it right now. */
export function isSupported(level: Level, state: GameState): boolean {
  const standing = state.block.orientation === 'standing';
  return occupiedCells(state.block).every((cell) =>
    TILE_RULES[currentTileKind(level, state, cell.x, cell.z)].supports(standing),
  );
}

/** A block standing on a waiting platform rides it to the other end of the track. */
function ride(level: Level, state: GameState): GameState {
  const { block } = state;
  if (block.orientation !== 'standing') return state;
  const index = platformIndexAt(level, state, block.x, block.z);
  const platform = level.platforms[index];
  if (!platform) return state;
  const ferried = state.ferried ^ (1 << index);
  const cell = platformCell(platform, (ferried & (1 << index)) !== 0);
  return { ...state, ferried, block: { x: cell.x, z: cell.z, orientation: 'standing' } };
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
 * 2. crumbling tiles it just left fall away and rhythm tiles take their next turn,
 * 3. if any part hangs over nothing, the block falls,
 * 4. a button under it flips every bridge (the block falls if its bridge flipped away),
 * 5. standing on a teleport sends it to the linked one,
 * 6. standing on a platform rides it to the other end of its track,
 * 7. it picks up coins under it and wins if it stands in an open goal.
 */
export function step(level: Level, state: GameState, direction: Direction): StepResult {
  const rolled = roll(state.block, direction);
  const landed: GameState = {
    ...state,
    block: rolled,
    broken: state.broken | bitsOf(level.crumbles, occupiedCells(state.block)),
    tick: level.rhythm ? (state.tick + 1) % RHYTHM_PERIOD : 0,
  };
  const base = { rolled, teleported: false, carried: false };
  if (!isSupported(level, landed)) return { ...base, state: landed, outcome: 'fell' };

  const pressed: GameState = pressesButton(level, rolled) ? { ...landed, switched: landed.switched ^ 1 } : landed;
  if (!isSupported(level, pressed)) return { ...base, state: pressed, outcome: 'fell' };

  const target = teleportTarget(level, rolled);
  const ridden = ride(level, target ? { ...pressed, block: target } : pressed);
  const next: GameState = { ...ridden, coins: state.coins | bitsOf(level.coins, occupiedCells(ridden.block)) };
  return {
    state: next,
    outcome: isWinning(level, next) ? 'won' : 'moved',
    rolled,
    teleported: target !== null,
    carried: ridden.ferried !== pressed.ferried,
  };
}
