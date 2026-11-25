import { analyze, solve } from '../solver';
import { initialState, step } from '../rules';
import { DIRECTIONS, type Direction, type GameState, type Level, type StepOutcome } from '../types';
import { level } from '../__fixtures__/level';

function replay(board: Level, path: readonly Direction[]): StepOutcome[] {
  let state = initialState(board);
  return path.map((direction) => {
    const result = step(board, state, direction);
    state = result.state;
    return result.outcome;
  });
}

/** True if any sequence of exactly `length` moves wins (exhaustive, for tiny boards only). */
function anySequenceWins(board: Level, length: number): boolean {
  const go = (state: GameState, left: number): boolean =>
    left > 0 &&
    DIRECTIONS.some((direction) => {
      const result = step(board, state, direction);
      if (result.outcome === 'fell') return false;
      if (result.outcome === 'won') return left === 1;
      return go(result.state, left - 1);
    });
  return go(initialState(board), length);
}

describe('solver', () => {
  it('finds the shortest path on a straight corridor', () => {
    expect(solve(level(['S##G']))).toEqual(['east', 'east']);
  });

  it('returns null when the goal is out of reach because of the block geometry', () => {
    // On a 1-wide strip a standing block can only stand on every third cell.
    expect(solve(level(['S#G']))).toBeNull();
  });

  it('returns null when the goal is separated by a gap', () => {
    expect(solve(level(['S##..##G']))).toBeNull();
  });

  it('finds a path around a corner', () => {
    const board = level([
      'S###',
      '...#',
      '...#',
      '...G',
    ]);
    expect(solve(board)).toEqual(['east', 'east', 'south', 'south']);
  });

  it.each([
    [['S###', '...#', '...#', '...G']],
    [['S##.', '###.', '.###', '..#G']],
    [['S#G']],
    [['S###', '####', '####', '##G#']],
    [['.##S#', '#####', '#.#..', 'G###.']],
  ])('agrees with exhaustive search on %j', (rows) => {
    const board = level(rows);
    const path = solve(board);
    let shortest: number | null = null;
    for (let n = 1; n <= 9 && shortest === null; n++) if (anySequenceWins(board, n)) shortest = n;
    if (path === null) {
      expect(shortest).toBeNull();
    } else {
      expect(path.length).toBe(shortest);
      const outcomes = replay(board, path);
      expect(outcomes.at(-1)).toBe('won');
      expect(outcomes.slice(0, -1).every((o) => o === 'moved')).toBe(true);
    }
  });

  it('is optimal: no shorter move sequence wins (exhaustive check)', () => {
    const board = level([
      'S###',
      '####',
      '####',
      '##G#',
    ]);
    const path = solve(board);
    expect(path).not.toBeNull();
    const length = path?.length ?? 0;
    expect(replay(board, path ?? []).at(-1)).toBe('won');
    for (let n = 1; n < length; n++) expect(anySequenceWins(board, n)).toBe(false);
  });

  it('reports how many states are reachable', () => {
    const stats = analyze(level(['S##G']));
    expect(stats.path).toEqual(['east', 'east']);
    // start, lying on cells 1-2, standing on the goal
    expect(stats.reachableStates).toBe(3);
  });
});

describe('solver with crumbling tiles and coins', () => {
  it('detours to collect every coin before the goal', () => {
    const open = solve(level(['S##G', '####', '####']));
    const withCoin = solve(level(['S##G', '####', '#c##']));
    expect(open).not.toBeNull();
    expect(withCoin).not.toBeNull();
    expect((withCoin ?? []).length).toBeGreaterThan((open ?? []).length);
  });

  it('knows a crumbled bridge cannot be crossed twice', () => {
    // The coin sits beyond a 1-wide bridge; fetching it means crossing the bridge twice.
    const solid = ['####.....', '#S######c', '####.....', '##G#.....'];
    const crumbling = ['####.....', '#Sxxxx##c', '####.....', '##G#.....'];
    expect(solve(level(solid))).toHaveLength(15); // control: a solid bridge works
    expect(solve(level(crumbling))).toBeNull();
  });

  it('agrees with exhaustive search on boards with crumbles and coins', () => {
    for (const rows of [['Sxx#', '#c#G'], ['S#x#', '##x#', '#c#G'], ['xS##', 'x##x', 'c#G#']]) {
      const board = level(rows);
      const path = solve(board);
      let shortest: number | null = null;
      for (let n = 1; n <= 9 && shortest === null; n++) if (anySequenceWins(board, n)) shortest = n;
      expect(path === null ? null : path.length).toBe(shortest);
    }
  });
});
