import { blockKey } from './block';
import { initialState, step } from './rules';
import { DIRECTIONS, type Direction, type GameState, type Level } from './types';

export interface SolveStats {
  /** Shortest move sequence, or null if the level cannot be solved. */
  readonly path: Direction[] | null;
  /** Number of distinct safe states reachable from the start. */
  readonly reachableStates: number;
}

export function stateKey(state: GameState): string {
  return `${blockKey(state.block)}|${state.broken}|${state.coins}|${state.tick}|${state.switched}|${state.ferried}`;
}

/**
 * Breadth-first search over game states (block position + orientation + board changes).
 * Uses the same `step` as the game, so every new mechanic is solved automatically.
 */
export function analyze(level: Level, start: GameState = initialState(level)): SolveStats {
  const startKey = stateKey(start);
  const parent = new Map<string, { from: string; direction: Direction } | null>([[startKey, null]]);
  const queue: GameState[] = [start];
  let winKey: string | null = null;

  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    if (current === undefined) break;
    const currentKey = stateKey(current);
    for (const direction of DIRECTIONS) {
      const result = step(level, current, direction);
      if (result.outcome === 'fell') continue;
      const key = stateKey(result.state);
      if (parent.has(key)) continue;
      parent.set(key, { from: currentKey, direction });
      if (result.outcome === 'won') {
        winKey ??= key;
        continue; // the block drops into the goal; nothing continues from here
      }
      queue.push(result.state);
    }
  }

  return { path: winKey === null ? null : rebuildPath(parent, winKey), reachableStates: parent.size };
}

export function solve(level: Level, start: GameState = initialState(level)): Direction[] | null {
  return analyze(level, start).path;
}

/** The first move of a shortest solution from `state`, or null when the goal can no longer be reached. */
export function nextMove(level: Level, state: GameState): Direction | null {
  return solve(level, state)?.[0] ?? null;
}

function rebuildPath(
  parent: ReadonlyMap<string, { from: string; direction: Direction } | null>,
  endKey: string,
): Direction[] {
  const path: Direction[] = [];
  let link = parent.get(endKey);
  while (link) {
    path.push(link.direction);
    link = parent.get(link.from);
  }
  return path.reverse();
}
