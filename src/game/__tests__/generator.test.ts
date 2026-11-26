import { createRandom, generateLevel, missingMechanics, type GeneratorOptions } from '../generator';
import { parseLevelOrThrow } from '../parser';
import { solve } from '../solver';

const BASE: GeneratorOptions = { seed: 3, width: 8, depth: 6, moves: [6, 14], iterations: 400 };

function check(options: GeneratorOptions) {
  const generated = generateLevel(options);
  expect(generated).not.toBeNull();
  if (!generated) throw new Error('nothing generated');
  const level = parseLevelOrThrow({ id: 'g', rows: generated.rows, minMoves: generated.minMoves });
  const path = solve(level);
  expect(path?.length).toBe(generated.minMoves);
  expect(generated.minMoves).toBeGreaterThanOrEqual(options.moves[0]);
  expect(generated.minMoves).toBeLessThanOrEqual(options.moves[1]);
  expect(missingMechanics(level, path ?? [], options.features ?? {})).toBe(0);
  return generated;
}

describe('generateLevel', () => {
  it('makes a solvable level whose minMoves matches the solver and lies in range', () => {
    check(BASE);
  });

  it('is deterministic for a seed', () => {
    expect(generateLevel(BASE)).toEqual(generateLevel(BASE));
    expect(generateLevel(BASE)?.rows).not.toEqual(generateLevel({ ...BASE, seed: 4 })?.rows);
  });

  it.each([
    ['crumbles', { crumbles: 3 }],
    ['coins', { coins: 2 }],
    ['teleport', { teleport: true }],
    ['rhythm', { rhythm: 3 }],
    ['bridges', { bridges: 2 }],
    ['platforms', { platforms: 1 }],
  ] as const)('the solution uses the requested %s', (_name, features) => {
    check({ ...BASE, features });
  });

  it('trims the board to its tiles', () => {
    const rows = check(BASE).rows;
    expect(rows[0]).toMatch(/[^.]/);
    expect(rows.at(-1)).toMatch(/[^.]/);
    expect(rows.some((row) => row[0] !== undefined && row[0] !== '.')).toBe(true);
  });
});

describe('createRandom', () => {
  it('repeats for the same seed and stays in [0, 1)', () => {
    const a = createRandom(42);
    const b = createRandom(42);
    for (let i = 0; i < 100; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
