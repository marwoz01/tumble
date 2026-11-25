import { parseLevel } from '../parser';
import { tileAt } from '../tiles';

const source = (rows: string[], minMoves = 3) => ({ id: 'L', rows, minMoves });

describe('parseLevel', () => {
  it('parses tiles, start and goal', () => {
    const result = parseLevel(source(['S#.', '.#G']));
    if (!result.ok) throw new Error(result.errors.join());
    const { level } = result;
    expect(level.width).toBe(3);
    expect(level.depth).toBe(2);
    expect(level.start).toEqual({ x: 0, z: 0, orientation: 'standing' });
    expect(level.goal).toEqual({ x: 2, z: 1 });
    expect(tileAt(level, 0, 0).kind).toBe('floor');
    expect(tileAt(level, 2, 0).kind).toBe('empty');
    expect(tileAt(level, 2, 1).kind).toBe('goal');
    expect(level.minMoves).toBe(3);
  });

  it('pads short rows with empty tiles and treats outside as empty', () => {
    const result = parseLevel(source(['S###', '#G']));
    if (!result.ok) throw new Error(result.errors.join());
    expect(result.level.width).toBe(4);
    expect(tileAt(result.level, 3, 1).kind).toBe('empty');
    expect(tileAt(result.level, -1, 0).kind).toBe('empty');
    expect(tileAt(result.level, 0, 99).kind).toBe('empty');
  });

  it('rejects a missing start or goal', () => {
    const result = parseLevel(source(['###G']));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join()).toMatch(/one start/);
    const noGoal = parseLevel(source(['S###']));
    expect(noGoal.ok).toBe(false);
    if (!noGoal.ok) expect(noGoal.errors.join()).toMatch(/one goal/);
  });

  it('rejects two starts or two goals', () => {
    const result = parseLevel(source(['S#S', 'G#G']));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join()).toMatch(/found 2/);
      expect(result.errors).toHaveLength(2);
    }
  });

  it('rejects unknown characters', () => {
    const result = parseLevel(source(['S#q#G']));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join()).toMatch(/unknown character 'q'/);
  });

  it('rejects an empty level and invalid minMoves', () => {
    expect(parseLevel(source([])).ok).toBe(false);
    expect(parseLevel(source(['S##G'], 0)).ok).toBe(false);
  });
});

describe('parseLevel: crumbling tiles and coins', () => {
  it('lists crumbling tiles and coins in reading order', () => {
    const result = parseLevel(source(['Sx#c', 'cx#G']));
    if (!result.ok) throw new Error(result.errors.join());
    expect(result.level.crumbles).toEqual([{ x: 1, z: 0 }, { x: 1, z: 1 }]);
    expect(result.level.coins).toEqual([{ x: 3, z: 0 }, { x: 0, z: 1 }]);
    expect(tileAt(result.level, 1, 0).kind).toBe('crumble');
    expect(tileAt(result.level, 3, 0).kind).toBe('floor'); // a coin lies on floor
  });

  it('rejects more crumbling tiles than the state can track', () => {
    const result = parseLevel(source(['S' + 'x'.repeat(31) + 'G']));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join()).toMatch(/at most 30 crumbling/);
  });
});
