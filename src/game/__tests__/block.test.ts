import { occupiedCells, roll } from '../block';
import { DIRECTIONS, type BlockState, type Direction } from '../types';

const standing: BlockState = { x: 5, z: 5, orientation: 'standing' };
const lyingX: BlockState = { x: 5, z: 5, orientation: 'lyingX' };
const lyingZ: BlockState = { x: 5, z: 5, orientation: 'lyingZ' };

describe('occupiedCells', () => {
  it('standing block occupies one cell', () => {
    expect(occupiedCells(standing)).toEqual([{ x: 5, z: 5 }]);
  });
  it('lying blocks occupy two cells along their axis', () => {
    expect(occupiedCells(lyingX)).toEqual([{ x: 5, z: 5 }, { x: 6, z: 5 }]);
    expect(occupiedCells(lyingZ)).toEqual([{ x: 5, z: 5 }, { x: 5, z: 6 }]);
  });
});

describe('roll', () => {
  const cases: [BlockState, Direction, BlockState][] = [
    // standing → lies down on the two cells in the direction of travel
    [standing, 'east', { x: 6, z: 5, orientation: 'lyingX' }],
    [standing, 'west', { x: 3, z: 5, orientation: 'lyingX' }],
    [standing, 'south', { x: 5, z: 6, orientation: 'lyingZ' }],
    [standing, 'north', { x: 5, z: 3, orientation: 'lyingZ' }],
    // lying along x: along its length stands up, sideways rolls over
    [lyingX, 'east', { x: 7, z: 5, orientation: 'standing' }],
    [lyingX, 'west', { x: 4, z: 5, orientation: 'standing' }],
    [lyingX, 'south', { x: 5, z: 6, orientation: 'lyingX' }],
    [lyingX, 'north', { x: 5, z: 4, orientation: 'lyingX' }],
    // lying along z
    [lyingZ, 'south', { x: 5, z: 7, orientation: 'standing' }],
    [lyingZ, 'north', { x: 5, z: 4, orientation: 'standing' }],
    [lyingZ, 'east', { x: 6, z: 5, orientation: 'lyingZ' }],
    [lyingZ, 'west', { x: 4, z: 5, orientation: 'lyingZ' }],
  ];

  it.each(cases)('%o rolled %s → %o', (from, direction, expected) => {
    expect(roll(from, direction)).toEqual(expected);
  });

  const opposite: Record<Direction, Direction> = { north: 'south', south: 'north', east: 'west', west: 'east' };

  it.each([standing, lyingX, lyingZ])('rolling back undoes a roll (%o)', (from) => {
    for (const direction of DIRECTIONS) {
      expect(roll(roll(from, direction), opposite[direction])).toEqual(from);
    }
  });

  it('a standing block rolled twice in one direction moves 3 cells', () => {
    expect(roll(roll(standing, 'east'), 'east')).toEqual({ x: 8, z: 5, orientation: 'standing' });
  });
});
