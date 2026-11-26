import { tileKindForChar } from './tiles';
import { MAX_TRACKED_ITEMS, type BlockState, type Cell, type Level, type Tile } from './types';

/**
 * ASCII level format, one string per row (row = z, column = x):
 *   '.' empty   '#' floor   'G' goal   'x' crumbling tile
 *   'S' start (floor, block standing)   'c' coin lying on a floor tile
 *   'T' teleport (none or exactly two, linked to each other)
 *   'a' / 'b' rhythm tiles, solid on even / odd turns
 *   'O' button   '+' bridge that starts solid   '=' bridge that starts open (every press flips all bridges)
 * Shorter rows are padded with empty tiles.
 */
export interface LevelSource {
  readonly id: string;
  readonly rows: readonly string[];
  readonly minMoves: number;
}

export const START_CHAR = 'S';
export const COIN_CHAR = 'c';

export type ParseResult =
  | { readonly ok: true; readonly level: Level }
  | { readonly ok: false; readonly errors: readonly string[] };

export function parseLevel(source: LevelSource): ParseResult {
  const errors: string[] = [];
  const depth = source.rows.length;
  const width = source.rows.reduce((max, row) => Math.max(max, row.length), 0);
  if (depth === 0 || width === 0) return { ok: false, errors: [`${source.id}: level is empty`] };

  const starts: Cell[] = [];
  const goals: Cell[] = [];
  const crumbles: Cell[] = [];
  const coins: Cell[] = [];
  const teleports: Cell[] = [];
  const buttons: Cell[] = [];
  const bridges: Cell[] = [];
  let rhythm = false;
  const tiles: Tile[][] = source.rows.map((row, z) => {
    const line: Tile[] = [];
    for (let x = 0; x < width; x++) {
      const char = row[x] ?? '.';
      if (char === START_CHAR || char === COIN_CHAR) {
        (char === START_CHAR ? starts : coins).push({ x, z });
        line.push({ kind: 'floor' });
        continue;
      }
      const kind = tileKindForChar(char);
      if (kind === undefined) {
        errors.push(`${source.id}: unknown character '${char}' at row ${z}, column ${x}`);
        line.push({ kind: 'empty' });
        continue;
      }
      if (kind === 'goal') goals.push({ x, z });
      if (kind === 'crumble') crumbles.push({ x, z });
      if (kind === 'teleport') teleports.push({ x, z });
      if (kind === 'button') buttons.push({ x, z });
      if (kind === 'bridgeOn' || kind === 'bridgeOff') bridges.push({ x, z });
      if (kind === 'rhythmA' || kind === 'rhythmB') rhythm = true;
      line.push({ kind });
    }
    return line;
  });

  if (starts.length !== 1) errors.push(`${source.id}: expected exactly one start 'S', found ${starts.length}`);
  if (goals.length !== 1) errors.push(`${source.id}: expected exactly one goal 'G', found ${goals.length}`);
  if (crumbles.length > MAX_TRACKED_ITEMS) {
    errors.push(`${source.id}: at most ${MAX_TRACKED_ITEMS} crumbling tiles, found ${crumbles.length}`);
  }
  if (coins.length > MAX_TRACKED_ITEMS) {
    errors.push(`${source.id}: at most ${MAX_TRACKED_ITEMS} coins, found ${coins.length}`);
  }
  if (teleports.length !== 0 && teleports.length !== 2) {
    errors.push(`${source.id}: teleports come in one pair, found ${teleports.length}`);
  }
  if ((buttons.length === 0) !== (bridges.length === 0)) {
    errors.push(`${source.id}: buttons and bridges need each other (${buttons.length} buttons, ${bridges.length} bridges)`);
  }
  if (!Number.isInteger(source.minMoves) || source.minMoves < 1) {
    errors.push(`${source.id}: minMoves must be a positive integer`);
  }

  const startCell = starts[0];
  const goal = goals[0];
  if (errors.length > 0 || startCell === undefined || goal === undefined) return { ok: false, errors };

  const start: BlockState = { x: startCell.x, z: startCell.z, orientation: 'standing' };
  return {
    ok: true,
    level: {
      id: source.id,
      width,
      depth,
      tiles,
      start,
      goal,
      crumbles,
      coins,
      teleports,
      rhythm,
      buttons,
      bridges,
      minMoves: source.minMoves,
    },
  };
}

/** For trusted, bundled levels: throws with every validation error. */
export function parseLevelOrThrow(source: LevelSource): Level {
  const result = parseLevel(source);
  if (!result.ok) throw new Error(result.errors.join('\n'));
  return result.level;
}
