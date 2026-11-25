import { level } from '../../game/__fixtures__/level';
import {
  DROP_HEIGHT,
  DROP_SECONDS,
  INTRO_PIECE_SECONDS,
  RIPPLE_SECONDS,
  SQUASH_SECONDS,
  cellRandom,
  dropOffset,
  introDelay,
  introDuration,
  popScale,
  rippleOffset,
  squash,
} from '../motion';

describe('scene motion', () => {
  const board = level(['S##G', '####']);

  it('the intro wave starts at the start cell and ends after the farthest piece', () => {
    expect(introDelay({ x: 0, z: 0 }, board)).toBe(0);
    expect(introDelay({ x: 3, z: 1 }, board)).toBeGreaterThan(introDelay({ x: 1, z: 0 }, board));
    expect(introDuration(board)).toBeCloseTo(introDelay({ x: 3, z: 1 }, board) + INTRO_PIECE_SECONDS);
  });

  it('pieces pop from nothing, overshoot, and settle at full size', () => {
    expect(popScale(-0.1)).toBe(0);
    expect(popScale(0)).toBe(0);
    const samples = Array.from({ length: 40 }, (_, i) => popScale((i / 39) * INTRO_PIECE_SECONDS));
    expect(Math.max(...samples)).toBeGreaterThan(1);
    expect(popScale(INTRO_PIECE_SECONDS)).toBeCloseTo(1);
    expect(popScale(10)).toBeCloseTo(1);
  });

  it('the block drops from above and lands exactly on the floor', () => {
    expect(dropOffset(-0.01)).toBeNull();
    expect(dropOffset(0)).toBeCloseTo(DROP_HEIGHT);
    expect(dropOffset(DROP_SECONDS)).toBeCloseTo(0);
    expect(dropOffset(5)).toBeCloseTo(0);
  });

  it('squash dips and returns to 1', () => {
    expect(squash(0)).toBe(1);
    expect(squash(SQUASH_SECONDS * 0.3)).toBeLessThan(1);
    expect(squash(SQUASH_SECONDS)).toBe(1);
  });

  it('the ripple lifts a tile and puts it back', () => {
    expect(rippleOffset(0)).toBe(0);
    expect(rippleOffset(RIPPLE_SECONDS / 2)).toBeGreaterThan(0);
    expect(rippleOffset(RIPPLE_SECONDS)).toBe(0);
  });

  it('cell randomness is stable and in range', () => {
    expect(cellRandom(3, 4)).toBe(cellRandom(3, 4));
    expect(cellRandom(3, 4)).not.toBe(cellRandom(4, 3));
    for (let i = 0; i < 50; i++) {
      const r = cellRandom(i, i * 7, i % 3);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThan(1);
    }
  });
});
