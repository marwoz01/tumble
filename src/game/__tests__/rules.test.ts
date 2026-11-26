import { initialState, isGoalOpen, step } from '../rules';
import { currentTileKind } from '../tiles';
import type { BlockState, GameState } from '../types';
import { at, level } from '../__fixtures__/level';

describe('step: basic rolling', () => {
  const board = level([
    '.....',
    '.S##G',
    '.###.',
  ]);

  it('moves onto floor', () => {
    expect(step(board, initialState(board), 'east')).toMatchObject({
      state: at({ x: 2, z: 1, orientation: 'lyingX' }),
      outcome: 'moved',
    });
  });

  it('falls when the whole block leaves the board', () => {
    expect(step(board, initialState(board), 'north').outcome).toBe('fell');
  });

  it('falls when only one half is over an empty tile', () => {
    // lying on (-1,1),(0,1): both empty
    expect(step(board, initialState(board), 'west').outcome).toBe('fell');
    // lyingZ on (1,1),(1,2) rolled east → (2,1),(2,2): both floor
    expect(step(board, at({ x: 1, z: 1, orientation: 'lyingZ' }), 'east').outcome).toBe('moved');
    // lyingZ on (3,1),(3,2) rolled east → (4,1) goal + (4,2) empty
    expect(step(board, at({ x: 3, z: 1, orientation: 'lyingZ' }), 'east').outcome).toBe('fell');
  });

  it('wins only when standing upright on the goal', () => {
    expect(step(board, at({ x: 2, z: 1, orientation: 'lyingX' }), 'east')).toMatchObject({
      state: at({ x: 4, z: 1, orientation: 'standing' }),
      outcome: 'won',
    });
  });

  it('lying across the goal is safe but does not win', () => {
    const wide = level(['S##G#']);
    expect(step(wide, at({ x: 1, z: 0, orientation: 'standing' }), 'east')).toMatchObject({
      state: at({ x: 2, z: 0, orientation: 'lyingX' }),
      outcome: 'moved',
    });
  });
});

describe('step: crumbling tiles', () => {
  //            x: 0123456
  const board = level(['Sxx#xxG', '#######']);
  const standingAt = (x: number, z = 0): GameState => at({ x, z, orientation: 'standing' });

  it('a crumbling tile holds the block while it is on it', () => {
    const result = step(board, initialState(board), 'east'); // lying on (1,0),(2,0)
    expect(result.outcome).toBe('moved');
    expect(result.state.broken).toBe(0);
  });

  it('falls away once the block has left it', () => {
    const onCrumbles = step(board, initialState(board), 'east').state;
    const off = step(board, onCrumbles, 'east'); // stands on (3,0)
    expect(off.outcome).toBe('moved');
    expect(currentTileKind(board, off.state, 1, 0)).toBe('empty');
    expect(currentTileKind(board, off.state, 2, 0)).toBe('empty');
    expect(currentTileKind(board, off.state, 4, 0)).toBe('crumble');
  });

  it('the block cannot go back over a broken tile', () => {
    const onCrumbles = step(board, initialState(board), 'east').state;
    const off = step(board, onCrumbles, 'east').state;
    expect(step(board, off, 'west').outcome).toBe('fell');
  });

  it('a standing block crumbles its single tile when it leaves', () => {
    const state = standingAt(4); // standing on crumble (4,0)
    const left = step(board, state, 'south'); // lies on (4,1),(4,2)? (4,2) is off the board
    expect(left.outcome).toBe('fell');
    const sideways = step(board, { ...state }, 'west'); // lies on (2,0),(3,0)
    expect(currentTileKind(board, sideways.state, 4, 0)).toBe('empty');
  });

  it('undoing is just using the previous state: nothing is mutated', () => {
    const before = initialState(board);
    step(board, before, 'east');
    expect(before.broken).toBe(0);
  });
});

describe('step: coins and the locked goal', () => {
  //            x: 012345
  const board = level(['S##G##', '#c####']);
  const block = (b: BlockState, coins = 0): GameState => ({ block: b, broken: 0, coins, tick: 0, switched: 0, ferried: 0 });

  it('the goal is closed while coins remain and then acts as floor', () => {
    const state = block({ x: 1, z: 0, orientation: 'lyingX' });
    expect(isGoalOpen(board, state)).toBe(false);
    const result = step(board, state, 'east'); // stands on the goal (3,0)
    expect(result.outcome).toBe('moved');
  });

  it('collects a coin by touching it with any part of the block', () => {
    const result = step(board, initialState(board), 'south'); // lies on (0,1),(0,2)? (0,2) is off
    expect(result.outcome).toBe('fell');
    const lying = step(board, block({ x: 0, z: 0, orientation: 'lyingZ' }), 'east'); // (1,0),(1,1)
    expect(lying.outcome).toBe('moved');
    expect(lying.state.coins).toBe(1);
  });

  it('wins on the goal once every coin is collected', () => {
    const result = step(board, block({ x: 1, z: 0, orientation: 'lyingX' }, 1), 'east');
    expect(result.outcome).toBe('won');
  });

  it('a falling block does not collect the coin', () => {
    const edge = level(['S##G', '.c..']);
    // lying on (1,0),(2,0) rolled south → (1,1) coin + (2,1) empty: falls
    const result = step(edge, at({ x: 1, z: 0, orientation: 'lyingX' }), 'south');
    expect(result.outcome).toBe('fell');
    expect(result.state.coins).toBe(0);
  });
});
