import { tileKindForChar } from './tiles';
import { MAX_TRACK_LENGTH } from './platforms';
import { MAX_TRACKED_ITEMS, type BlockState, type Cell, type Level, type Platform, type Tile } from './types';

/**
 * ASCII level format, one string per row (row = z, column = x):
 *   '.' empty   '#' floor   'G' goal   'x' crumbling tile
 *   'S' start (floor, block standing)   'c' coin lying on a floor tile
 *   'T' teleport (none or exactly two, linked to each other)
 *   'a' / 'b' rhythm tiles, solid on even / odd turns
 *   'O' button   '+' bridge that starts solid   '=' bridge that starts open (every press flips all bridges)
 *   'P' platform at one end of its track   '-' the rest of the track (a straight line); the platform
 *   carries a block standing on it to the other end and waits there
 * Shorter rows are padded with empty tiles.
 */
export interface LevelSource {
  readonly id: string;
  readonly rows: readonly string[];
  readonly minMoves: number;
}

export const START_CHAR = 'S';
export const COIN_CHAR = 'c';
export const PLATFORM_CHAR = 'P';
/** Platforms per level; each multiplies the solver's state space by its period. */
export const MAX_PLATFORMS = 3;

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
  const platformStarts: Cell[] = [];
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
      if (char === PLATFORM_CHAR) {
        platformStarts.push({ x, z });
        line.push({ kind: 'track' });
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
  const platforms = readPlatforms(source.id, tiles, platformStarts, errors);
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
      platforms,
      minMoves: source.minMoves,
    },
  };
}

/** Each 'P' with the straight run of track through it. Every track cell must belong to exactly one platform. */
function readPlatforms(id: string, tiles: readonly (readonly Tile[])[], starts: readonly Cell[], errors: string[]): Platform[] {
  const isTrack = (x: number, z: number) => tiles[z]?.[x]?.kind === 'track';
  const run = (cell: Cell, dx: number, dz: number): Cell[] => {
    let x = cell.x;
    let z = cell.z;
    while (isTrack(x - dx, z - dz)) {
      x -= dx;
      z -= dz;
    }
    const cells: Cell[] = [];
    for (; isTrack(x, z); x += dx, z += dz) cells.push({ x, z });
    return cells;
  };
  if (starts.length > MAX_PLATFORMS) errors.push(`${id}: at most ${MAX_PLATFORMS} platforms, found ${starts.length}`);
  const claimed = new Set<string>();
  const platforms: Platform[] = [];
  for (const start of starts) {
    const across = run(start, 1, 0);
    const down = run(start, 0, 1);
    if ((across.length > 1) === (down.length > 1)) {
      errors.push(`${id}: the platform at row ${start.z}, column ${start.x} needs a straight track in one direction`);
      continue;
    }
    const line = across.length > 1 ? across : down;
    const first = line[0];
    const track = first !== undefined && first.x === start.x && first.z === start.z ? line : [...line].reverse();
    const head = track[0];
    if (!head || head.x !== start.x || head.z !== start.z) {
      errors.push(`${id}: the platform at row ${start.z}, column ${start.x} must sit at one end of its track`);
      continue;
    }
    if (track.length > MAX_TRACK_LENGTH) {
      errors.push(`${id}: track at row ${start.z}, column ${start.x} is longer than ${MAX_TRACK_LENGTH}`);
    }
    for (const cell of track) {
      const key = `${cell.x},${cell.z}`;
      if (claimed.has(key)) errors.push(`${id}: two platforms share the track at row ${cell.z}, column ${cell.x}`);
      claimed.add(key);
    }
    platforms.push({ track });
  }
  tiles.forEach((row, z) =>
    row.forEach((tile, x) => {
      if (tile.kind === 'track' && !claimed.has(`${x},${z}`)) {
        errors.push(`${id}: track at row ${z}, column ${x} has no platform`);
      }
    }),
  );
  return platforms;
}

/** For trusted, bundled levels: throws with every validation error. */
export function parseLevelOrThrow(source: LevelSource): Level {
  const result = parseLevel(source);
  if (!result.ok) throw new Error(result.errors.join('\n'));
  return result.level;
}
