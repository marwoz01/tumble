import { occupiedCells, roll, sameBlock } from './block';
import { parseLevel } from './parser';
import { initialState, step } from './rules';
import { createRandom } from './random';
import { analyze, stateKey } from './solver';
import { tileAt } from './tiles';
import { DIRECTIONS, type Direction, type GameState, type Level, type TileKind } from './types';

/**
 * Level generator: a design tool for us, not part of the game.
 *
 * Simulated annealing over ASCII boards. It starts from a random blob of floor with the requested
 * special tiles, then keeps mutating it (add/remove a tile, move start/goal/specials, flip a variant)
 * and keeps changes that make the solver's shortest solution longer, as long as:
 * - the level stays solvable and within the requested move range,
 * - the shortest solution actually uses every requested mechanic,
 * - the board stays compact (fewer tiles score better, lone specks score worse).
 * Everything is seeded, so the same options always give the same level.
 */

export interface GeneratorFeatures {
  readonly crumbles?: number;
  readonly coins?: number;
  readonly teleport?: boolean;
  /** Number of rhythm tiles. */
  readonly rhythm?: number;
  /** Number of bridge tiles; one button is added with them. */
  readonly bridges?: number;
  /** Number of moving platforms (each on its own straight track of 3–5 cells). */
  readonly platforms?: number;
}

export interface GeneratorOptions {
  readonly seed: number;
  /** Largest board size. */
  readonly width: number;
  readonly depth: number;
  /** Accepted range for the shortest solution. */
  readonly moves: readonly [number, number];
  readonly features?: GeneratorFeatures;
  /** Annealing steps (each one runs the solver once). */
  readonly iterations?: number;
  /** Boards with fewer tiles score worse: for the bigger levels later in the game (default: no minimum). */
  readonly minTiles?: number;
}

export interface GeneratedLevel {
  readonly rows: string[];
  readonly minMoves: number;
  /** Number of distinct states reachable from the start (a rough measure of how much there is to explore). */
  readonly reachableStates: number;
  readonly score: number;
}

type Grid = string[][];

interface Evaluation {
  readonly score: number;
  readonly minMoves: number;
  readonly reachable: number;
  /** Requested mechanics the shortest solution does not use. */
  readonly missing: number;
}

const SPECIAL = new Set(['S', 'G', 'c', 'x', 'T', 'a', 'b', 'O', '+', '=']);
const UNSOLVABLE = -1e9;

export { createRandom } from './random';

class Generator {
  private readonly random: () => number;
  private readonly options: GeneratorOptions;

  constructor(options: GeneratorOptions) {
    this.options = options;
    this.random = createRandom(options.seed);
  }

  private int(max: number): number {
    return Math.floor(this.random() * max);
  }

  private pick<T>(items: readonly T[]): T | undefined {
    return items[this.int(items.length)];
  }

  private cells(grid: Grid, match: (char: string) => boolean): [number, number][] {
    const found: [number, number][] = [];
    grid.forEach((row, z) => row.forEach((char, x) => match(char) && found.push([x, z])));
    return found;
  }

  /** A random blob of overlapping rectangles with the requested special tiles on it. */
  private seedGrid(): Grid {
    const { width, depth } = this.options;
    const grid: Grid = Array.from({ length: depth }, () => Array.from({ length: width }, () => '.'));
    // Bigger boards (minTiles) start from a bigger blob.
    const rects = 3 + this.int(3) + Math.floor((this.options.minTiles ?? 0) / 14);
    for (let r = 0; r < rects; r++) {
      const w = 2 + this.int(4);
      const d = 2 + this.int(3);
      const x0 = this.int(Math.max(1, width - w + 1));
      const z0 = this.int(Math.max(1, depth - d + 1));
      for (let z = z0; z < Math.min(depth, z0 + d); z++) {
        const row = grid[z];
        if (!row) continue;
        for (let x = x0; x < Math.min(width, x0 + w); x++) row[x] = '#';
      }
    }
    const place = (char: string) => {
      const spot = this.pick(this.cells(grid, (c) => c === '#'));
      const row = spot && grid[spot[1]];
      if (spot && row) row[spot[0]] = char;
    };
    place('S');
    place('G');
    const f = this.options.features ?? {};
    for (let i = 0; i < (f.crumbles ?? 0); i++) place('x');
    for (let i = 0; i < (f.coins ?? 0); i++) place('c');
    if (f.teleport) {
      place('T');
      place('T');
    }
    for (let i = 0; i < (f.rhythm ?? 0); i++) place(this.random() < 0.5 ? 'a' : 'b');
    if ((f.bridges ?? 0) > 0) {
      place('O');
      for (let i = 0; i < (f.bridges ?? 0); i++) place(this.random() < 0.5 ? '=' : '+');
    }
    for (let i = 0; i < (f.platforms ?? 0); i++) this.layTrack(grid);
    return grid;
  }

  /** A straight track over empty or plain tiles, platform at one end. Tracks stay put while annealing. */
  private layTrack(grid: Grid): void {
    const { width, depth } = this.options;
    for (let attempt = 0; attempt < 50; attempt++) {
      const length = 3 + this.int(3);
      const across = this.random() < 0.5;
      const x0 = this.int(Math.max(1, width - (across ? length : 0)));
      const z0 = this.int(Math.max(1, depth - (across ? 0 : length)));
      const cells = Array.from({ length }, (_, i) => (across ? { x: x0 + i, z: z0 } : { x: x0, z: z0 + i }));
      const free = cells.every(({ x, z }) => {
        const char = grid[z]?.[x];
        return char === '.' || char === '#';
      });
      // Keep tracks apart so two never merge into one line.
      const clear = cells.every(({ x, z }) =>
        [grid[z - 1]?.[x], grid[z + 1]?.[x], grid[z]?.[x - 1], grid[z]?.[x + 1]].every((n) => n !== '-' && n !== 'P'),
      );
      if (!free || !clear) continue;
      cells.forEach(({ x, z }, i) => {
        const row = grid[z];
        if (row) row[x] = i === 0 ? 'P' : '-';
      });
      return;
    }
  }

  private mutate(source: Grid): Grid {
    const grid = source.map((row) => [...row]);
    const set = (x: number, z: number, char: string) => {
      const row = grid[z];
      if (row) row[x] = char;
    };
    const roll = this.random();
    if (roll < 0.55) {
      // Grow or shrink the board by one tile, mostly at its edge.
      const x = this.int(this.options.width);
      const z = this.int(this.options.depth);
      const char = grid[z]?.[x];
      if (char === '.') set(x, z, '#');
      else if (char === '#') set(x, z, '.');
    } else {
      // Move a special tile (or the start/goal) to a plain floor tile, or flip its variant.
      const special = this.pick(this.cells(grid, (c) => SPECIAL.has(c)));
      if (!special) return grid;
      const [x, z] = special;
      const char = grid[z]?.[x] ?? '#';
      const flips: Readonly<Record<string, string>> = { a: 'b', b: 'a', '=': '+', '+': '=' };
      const flipped = flips[char];
      if (flipped && this.random() < 0.3) {
        set(x, z, flipped);
        return grid;
      }
      const target = this.pick(this.cells(grid, (c) => c === '#'));
      if (!target) return grid;
      set(x, z, '#');
      set(target[0], target[1], char);
    }
    return grid;
  }

  private evaluate(grid: Grid): Evaluation {
    const rows = grid.map((row) => row.join(''));
    const parsed = parseLevel({ id: 'generated', rows, minMoves: 1 });
    if (!parsed.ok) return { score: UNSOLVABLE, minMoves: 0, reachable: 0, missing: 0 };
    const level = parsed.level;
    const { path, reachableStates } = analyze(level);
    if (!path) return { score: UNSOLVABLE, minMoves: 0, reachable: reachableStates, missing: 0 };

    const [low, high] = this.options.moves;
    const moves = path.length;
    let score = moves > high ? high - (moves - high) * 3 : moves;
    if (moves < low) score -= (low - moves) * 0.5;
    const missing = missingMechanics(level, path, this.options.features ?? {});
    score -= missing * 10;

    // Compact, tidy boards: few tiles, short outline, and every tile reachable by the block.
    const touched = touchedCells(level);
    let tiles = 0;
    let outline = 0;
    let unreachable = 0;
    grid.forEach((row, z) =>
      row.forEach((char, x) => {
        if (char === '.') return;
        tiles++;
        if (char !== '-' && !touched.has(`${x},${z}`)) unreachable++;
        for (const n of [grid[z - 1]?.[x], grid[z + 1]?.[x], row[x - 1], row[x + 1]]) {
          if (n === undefined || n === '.') outline++;
        }
      }),
    );
    // More reachable states = more choices to get wrong (weak: big boards have many states anyway).
    score += 0.5 * Math.log2(reachableStates);
    score -= tiles * 0.1 + outline * 0.06 + unreachable * 1.2;
    score -= Math.max(0, (this.options.minTiles ?? 0) - tiles) * 0.6;
    score += this.mechanicsBonus(rows, moves);
    return { score, minMoves: moves, reachable: reachableStates, missing };
  }

  /**
   * Rewards mechanics that shape the puzzle instead of lying around: for each requested one,
   * the level is solved again with it disabled. If the minimum changes, it matters (+4);
   * if the level becomes impossible, it is the only way through (+2 more).
   */
  private mechanicsBonus(rows: readonly string[], moves: number): number {
    const f = this.options.features ?? {};
    const disabled: string[][] = [];
    if ((f.crumbles ?? 0) > 0) disabled.push(rows.map((row) => row.replace(/x/g, '#')));
    if ((f.coins ?? 0) > 0) disabled.push(rows.map((row) => row.replace(/c/g, '#')));
    if (f.teleport) disabled.push(rows.map((row) => row.replace(/T/g, '#')));
    if ((f.rhythm ?? 0) > 0) disabled.push(rows.map((row) => row.replace(/[ab]/g, '#')));
    if ((f.bridges ?? 0) > 0) disabled.push(rows.map((row) => row.replace(/O/g, '#').replace(/[=+]/g, '#')));
    if ((f.platforms ?? 0) > 0) disabled.push(rows.map((row) => row.replace(/[P-]/g, '.')));
    let bonus = 0;
    for (const variant of disabled) {
      const parsed = parseLevel({ id: 'variant', rows: variant, minMoves: 1 });
      const path = parsed.ok ? analyze(parsed.level).path : null;
      if (path === null) bonus += 6;
      else if (path.length !== moves) bonus += 4;
    }
    return bonus;
  }

  run(): GeneratedLevel | null {
    const iterations = this.options.iterations ?? 2000;
    const [low, high] = this.options.moves;

    let current = this.seedGrid();
    let currentScore = this.evaluate(current).score;
    for (let attempt = 0; attempt < 200 && currentScore === UNSOLVABLE; attempt++) {
      current = this.seedGrid();
      currentScore = this.evaluate(current).score;
    }
    if (currentScore === UNSOLVABLE) return null;

    let best: GeneratedLevel | null = null;
    for (let i = 0; i < iterations; i++) {
      const temperature = 2 * (1 - i / iterations) + 0.05;
      const candidate = this.mutate(current);
      const result = this.evaluate(candidate);
      if (result.score === UNSOLVABLE) continue;
      if (result.score >= currentScore || this.random() < Math.exp((result.score - currentScore) / temperature)) {
        current = candidate;
        currentScore = result.score;
      }
      const valid = result.minMoves >= low && result.minMoves <= high && result.missing === 0;
      if (valid && (!best || result.score > best.score)) {
        best = { rows: trim(candidate), minMoves: result.minMoves, reachableStates: result.reachable, score: result.score };
      }
    }
    return best;
  }
}

/** Cells the block can ever rest on, over every reachable state. */
function touchedCells(level: Level): Set<string> {
  const start = initialState(level);
  const seen = new Set<string>([stateKey(start)]);
  const queue: GameState[] = [start];
  const cells = new Set<string>();
  for (let head = 0; head < queue.length; head++) {
    const state = queue[head];
    if (!state) break;
    for (const cell of occupiedCells(state.block)) cells.add(`${cell.x},${cell.z}`);
    for (const direction of DIRECTIONS) {
      const result = step(level, state, direction);
      if (result.outcome === 'fell') continue;
      for (const cell of occupiedCells(roll(state.block, direction))) cells.add(`${cell.x},${cell.z}`);
      const key = stateKey(result.state);
      if (result.outcome === 'won' || seen.has(key)) continue;
      seen.add(key);
      queue.push(result.state);
    }
  }
  return cells;
}

/** How many requested mechanics the solution does not use. */
export function missingMechanics(level: Level, path: readonly Direction[], features: GeneratorFeatures): number {
  let state: GameState = initialState(level);
  const used = new Set<string>();
  const touched = (kinds: TileKind[], s: GameState) =>
    occupiedCells(s.block).some((cell) => kinds.includes(tileAt(level, cell.x, cell.z).kind));
  for (const direction of path) {
    const result = step(level, state, direction);
    if (!sameBlock(roll(state.block, direction), result.state.block)) used.add('teleport');
    if (result.state.switched !== state.switched) used.add('button');
    if (result.carried) used.add('platform');
    state = result.state;
    if (touched(['crumble'], state) || state.broken !== 0) used.add('crumble');
    if (touched(['rhythmA', 'rhythmB'], state)) used.add('rhythm');
    if (touched(['bridgeOn', 'bridgeOff'], state)) used.add('bridge');
  }
  let missing = 0;
  if ((features.crumbles ?? 0) > 0 && !used.has('crumble')) missing++;
  if (features.teleport && !used.has('teleport')) missing++;
  if ((features.rhythm ?? 0) > 0 && !used.has('rhythm')) missing++;
  if ((features.bridges ?? 0) > 0) missing += (used.has('button') ? 0 : 1) + (used.has('bridge') ? 0 : 1);
  if ((features.platforms ?? 0) > 0 && !used.has('platform')) missing++;
  return missing;
}

/** Drops empty rows and columns around the board, and trailing empty tiles. */
function trim(grid: Grid): string[] {
  const rows = grid.map((row) => row.join(''));
  const used = rows.filter((row) => /[^.]/.test(row));
  const left = Math.min(...used.map((row) => row.search(/[^.]/)));
  const first = rows.findIndex((row) => /[^.]/.test(row));
  const last = rows.length - 1 - [...rows].reverse().findIndex((row) => /[^.]/.test(row));
  return rows.slice(first, last + 1).map((row) => row.slice(left).replace(/\.+$/, ''));
}

/** Generates one level, or null if nothing in range was found. */
export function generateLevel(options: GeneratorOptions): GeneratedLevel | null {
  return new Generator(options).run();
}
