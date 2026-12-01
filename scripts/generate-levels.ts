/**
 * Prints candidate levels to paste into src/levels/levels.ts.
 *
 *   npm run generate -- --moves 14-20 --size 10x7 --teleport --count 5
 *   npm run generate -- --moves 10-16 --crumbles 4 --coins 2 --seed 7
 *   npm run generate -- --moves 12-18 --rhythm 4 --bridges 3
 *
 * Options: --count N, --seed N, --size WxD, --moves MIN-MAX, --iterations N, --min-tiles N,
 *          --crumbles N, --coins N, --teleport, --rhythm N, --bridges N, --platforms N
 */
import { generateLevel, type GeneratorFeatures } from '../src/game/generator';

function readArgs(argv: readonly string[]): Map<string, string> {
  const args = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (!key?.startsWith('--')) continue;
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) args.set(key.slice(2), 'true');
    else {
      args.set(key.slice(2), value);
      i++;
    }
  }
  return args;
}

const args = readArgs(process.argv.slice(2));
const number = (key: string, fallback: number) => Number(args.get(key) ?? fallback);
const [width = 9, depth = 7] = (args.get('size') ?? '9x7').split('x').map(Number);
const [low = 10, high = 16] = (args.get('moves') ?? '10-16').split('-').map(Number);
const features: GeneratorFeatures = {
  crumbles: number('crumbles', 0),
  coins: number('coins', 0),
  teleport: args.has('teleport'),
  rhythm: number('rhythm', 0),
  bridges: number('bridges', 0),
  platforms: number('platforms', 0),
};
const count = number('count', 3);
const firstSeed = number('seed', 1);

for (let i = 0; i < count; i++) {
  const seed = firstSeed + i;
  const level = generateLevel({
    seed,
    width,
    depth,
    moves: [low, high],
    features,
    iterations: number('iterations', 2500),
    minTiles: number('min-tiles', 0),
  });
  if (!level) {
    console.log(`// seed ${seed}: nothing found in range ${low}-${high}`);
    continue;
  }
  console.log(`// seed ${seed}: ${level.minMoves} moves, ${level.reachableStates} reachable states`);
  console.log(`{\n  id: 'TODO',\n  minMoves: ${level.minMoves},\n  rows: [\n${level.rows.map((row) => `    '${row}',`).join('\n')}\n  ],\n},`);
}
