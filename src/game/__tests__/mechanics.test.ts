import { parseLevel } from '../parser';
import { initialState, step } from '../rules';
import { solve } from '../solver';
import { currentTileKind } from '../tiles';
import type { Direction, GameState, Level, StepOutcome } from '../types';
import { at, level } from '../__fixtures__/level';

function play(board: Level, moves: Direction[], from: GameState = initialState(board)) {
  let state = from;
  const outcomes: StepOutcome[] = [];
  for (const move of moves) {
    const result = step(board, state, move);
    state = result.state;
    outcomes.push(result.outcome);
  }
  return { state, outcomes };
}

describe('teleports', () => {
  //                    x: 0123
  const board = level(['S##T', '....', 'T##G']);

  it('a block standing on a teleport arrives standing on the other one', () => {
    const { state, outcomes } = play(board, ['east', 'east']);
    expect(outcomes).toEqual(['moved', 'moved']);
    expect(state.block).toEqual({ x: 0, z: 2, orientation: 'standing' });
  });

  it('a lying block is not teleported', () => {
    const result = step(board, at({ x: 1, z: 0, orientation: 'standing' }), 'east');
    expect(result.state.block).toEqual({ x: 2, z: 0, orientation: 'lyingX' });
  });

  it('the solver uses the teleport', () => {
    expect(solve(board)).toEqual(['east', 'east', 'east', 'east']);
  });

  it('teleports only once per move: stepping back onto the arrival tile sends the block back', () => {
    const { state } = play(board, ['east', 'east', 'east', 'west']);
    expect(state.block).toEqual({ x: 3, z: 0, orientation: 'standing' });
  });
});

describe('rhythm tiles', () => {
  it('B tiles are solid on odd turns, A tiles on even turns', () => {
    const onB = level(['Sb##', 'G...']);
    const onA = level(['Sa##', 'G...']);
    expect(step(onB, initialState(onB), 'east').outcome).toBe('moved');
    expect(step(onA, initialState(onA), 'east').outcome).toBe('fell');
  });

  it('the turn alternates with every move', () => {
    const board = level(['S#a#', 'G...']);
    expect(currentTileKind(board, initialState(board), 2, 0)).toBe('rhythmA');
    const { state } = play(board, ['east']);
    expect(state.tick).toBe(1);
    expect(currentTileKind(board, state, 2, 0)).toBe('empty');
    expect(play(board, ['east', 'west']).state.tick).toBe(0);
  });

  it('levels without rhythm tiles never count turns', () => {
    const board = level(['S###', 'G...']);
    expect(play(board, ['east', 'west', 'east']).state.tick).toBe(0);
  });

  it('timing matters: the solver waits for the right turn', () => {
    // The straight route reaches the B tile on an even turn; the block must waste a move first.
    const rows = ['####.....', '#S##b##G#', '####.....', '####.....'];
    const path = solve(level(rows));
    expect(solve(level(rows.map((row) => row.replace('b', '#'))))?.length).toBe(4);
    expect(path?.length).toBe(11);
    expect(play(level(rows), path ?? []).outcomes.at(-1)).toBe('won');
  });
});

describe('buttons and bridges', () => {
  it('pressing a button closes open bridges', () => {
    // x: 012345
    const board = level(['SO#=#G']);
    const { state, outcomes } = play(board, ['east', 'east']); // lies on O,# then stands on '='
    expect(outcomes).toEqual(['moved', 'moved']);
    expect(state.switched).toBe(1);
  });

  it('without the press, an open bridge does not hold the block', () => {
    const board = level(['S##=', 'O...', 'G...']);
    expect(play(board, ['east', 'east']).outcomes).toEqual(['moved', 'fell']);
  });

  it('a bridge flipped away under the block makes it fall', () => {
    const board = level(['SO+', 'G..']);
    expect(step(board, initialState(board), 'east').outcome).toBe('fell');
  });

  it('every press flips the bridges again', () => {
    const board = level(['##O##', 'G..S=']);
    const from = at({ x: 0, z: 0, orientation: 'lyingX' });
    expect(play(board, ['east'], from).state.switched).toBe(1);
    expect(play(board, ['east', 'west'], from).state.switched).toBe(1);
    expect(play(board, ['east', 'west', 'east'], from).state.switched).toBe(0);
  });
});

describe('parser: new tiles', () => {
  it('lists teleports, buttons, bridges and notes rhythm', () => {
    const result = parseLevel({ id: 't', rows: ['STa', 'O+=', 'T#G'], minMoves: 1 });
    if (!result.ok) throw new Error(result.errors.join());
    expect(result.level.teleports).toEqual([{ x: 1, z: 0 }, { x: 0, z: 2 }]);
    expect(result.level.buttons).toEqual([{ x: 0, z: 1 }]);
    expect(result.level.bridges).toEqual([{ x: 1, z: 1 }, { x: 2, z: 1 }]);
    expect(result.level.rhythm).toBe(true);
  });

  it('rejects a lone teleport and bridges without a button', () => {
    expect(parseLevel({ id: 't', rows: ['ST#G'], minMoves: 1 }).ok).toBe(false);
    expect(parseLevel({ id: 't', rows: ['S=#G'], minMoves: 1 }).ok).toBe(false);
    expect(parseLevel({ id: 't', rows: ['SO#G'], minMoves: 1 }).ok).toBe(false);
  });
});

describe('platforms (ferries)', () => {
  //                    x: 0123456789
  const board = level(['S##P---##G']);

  it('a block standing on the platform rides to the far end of the track', () => {
    const result = play(board, ['east', 'east']);
    expect(result.outcomes).toEqual(['moved', 'moved']);
    expect(result.state.block).toEqual({ x: 6, z: 0, orientation: 'standing' });
    expect(result.state.ferried).toBe(1);
    const ride = step(board, play(board, ['east']).state, 'east');
    expect(ride.carried).toBe(true);
    expect(ride.rolled).toEqual({ x: 3, z: 0, orientation: 'standing' });
  });

  it('the solver crosses with the platform', () => {
    expect(solve(board)).toEqual(['east', 'east', 'east', 'east']);
  });

  it('the platform waits at the far end and carries the block back', () => {
    const { state } = play(board, ['east', 'east', 'east', 'west']);
    expect(state.block).toEqual({ x: 3, z: 0, orientation: 'standing' });
    expect(state.ferried).toBe(0);
  });

  it('the empty track does not hold the block', () => {
    expect(play(board, ['east', 'east', 'west']).outcomes.at(-1)).toBe('fell');
  });

  it('a lying block is held by the platform but not carried', () => {
    const result = step(board, at({ x: 1, z: 0, orientation: 'standing' }), 'east');
    expect(result.outcome).toBe('moved');
    expect(result.carried).toBe(false);
    expect(result.state.ferried).toBe(0);
  });

  it('parses tracks in both directions, starting at the platform', () => {
    const result = parseLevel({ id: 'p', rows: ['S#-', '..-', '..P', '#G#'], minMoves: 1 });
    if (!result.ok) throw new Error(result.errors.join());
    expect(result.level.platforms).toEqual([{ track: [{ x: 2, z: 2 }, { x: 2, z: 1 }, { x: 2, z: 0 }] }]);
  });

  it('rejects a platform in the middle of its track, a track without a platform, and shared tracks', () => {
    expect(parseLevel({ id: 'p', rows: ['S#-P-#G'], minMoves: 1 }).ok).toBe(false);
    expect(parseLevel({ id: 'p', rows: ['S#--#G'], minMoves: 1 }).ok).toBe(false);
    expect(parseLevel({ id: 'p', rows: ['S#P--P#G'], minMoves: 1 }).ok).toBe(false);
  });
});
