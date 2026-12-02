import { BIOME_SECTIONS, LEVELS } from '../../levels';
import {
  biomeProgress,
  finishedBiome,
  furthestOpenBiome,
  isBiomeUnlocked,
  isLevelOpen,
  levelsMissingToUnlock,
  migrateProgress,
  useProgressStore,
  type LevelProgress,
} from '../progressStore';
import { BIOME_COMPLETE_COINS, FIRST_WIN_COINS, PERFECT_BONUS_COINS } from '../rewards';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

/** Completed levels by (biome, position within the biome). */
function done(...cells: readonly [number, number][]): Record<string, LevelProgress> {
  const completed: Record<string, LevelProgress> = {};
  for (const [biome, position] of cells) {
    const index = BIOME_SECTIONS[biome]?.levelIndices[position];
    const level = index === undefined ? undefined : LEVELS[index];
    if (!level) throw new Error(`no level ${biome}/${position}`);
    completed[level.id] = { bestMoves: level.minMoves };
  }
  return completed;
}

const first = (biome: number, count: number) => Array.from({ length: count }, (_, i) => [biome, i] as [number, number]);

/** Positions (0-based) of the open levels in a biome. */
function openPositions(biome: number, completed: Record<string, LevelProgress>): number[] {
  const indices = BIOME_SECTIONS[biome]?.levelIndices ?? [];
  return indices.flatMap((index, position) => (isLevelOpen(index, completed) ? [position] : []));
}

describe('unlocking', () => {
  it('a new game opens only the first biome and its first three levels', () => {
    expect(isBiomeUnlocked(0, {})).toBe(true);
    expect(isBiomeUnlocked(1, {})).toBe(false);
    expect(openPositions(0, {})).toEqual([0, 1, 2]);
    expect(openPositions(1, {})).toEqual([]);
  });

  it('finishing a level opens the next one, so three unfinished stay open', () => {
    expect(openPositions(0, done([0, 0]))).toEqual([0, 1, 2, 3]);
  });

  it('a player stuck on level 5 can still play 6 and 7', () => {
    expect(openPositions(0, done(...first(0, 4)))).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('the next biome opens only once every level of the previous one is finished, its levels start over at three', () => {
    expect(isBiomeUnlocked(1, done(...first(0, 9)))).toBe(false);
    expect(levelsMissingToUnlock(1, done(...first(0, 9)))).toBe(1);
    expect(levelsMissingToUnlock(1, done(...first(0, 7)))).toBe(3);
    const all = done(...first(0, 10));
    expect(isBiomeUnlocked(1, all)).toBe(true);
    expect(levelsMissingToUnlock(1, all)).toBe(0);
    expect(openPositions(1, all)).toEqual([0, 1, 2]);
    expect(isBiomeUnlocked(2, all)).toBe(false);
  });

  it('counts levels finished out of order', () => {
    const skipping = done([0, 0], [0, 1], [0, 3], [0, 4], [0, 5], [0, 6], [0, 8]);
    expect(biomeProgress(0, skipping).completed).toBe(7);
    expect(isBiomeUnlocked(1, skipping)).toBe(false);
    // Levels 3 and 8 (positions 2 and 7) are still unfinished, so everything up to the end is open.
    expect(openPositions(0, skipping)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('counts stars only for levels in the minimum number of moves', () => {
    const level = LEVELS[0];
    if (!level) throw new Error('no levels');
    const progress = biomeProgress(0, { [level.id]: { bestMoves: level.minMoves + 3 } });
    expect(progress).toEqual({ completed: 1, stars: 0, total: 10 });
  });

  it('the biome being climbed is the furthest open one', () => {
    expect(furthestOpenBiome({})).toBe(0);
    expect(furthestOpenBiome(done(...first(0, 9)))).toBe(0);
    expect(furthestOpenBiome(done(...first(0, 10)))).toBe(1);
    expect(furthestOpenBiome(done(...first(0, 10), ...first(1, 10)))).toBe(2);
  });

  it('knows no biome outside the list', () => {
    expect(isBiomeUnlocked(-1, {})).toBe(false);
    expect(isBiomeUnlocked(BIOME_SECTIONS.length, {})).toBe(false);
  });
});

describe('biome rewards', () => {
  const store = () => useProgressStore.getState();
  beforeEach(() => store().reset());

  it('winning the last open level of a biome earns its skin and a coin bonus, once', () => {
    const indices = BIOME_SECTIONS[1]?.levelIndices ?? [];
    const levels = indices.flatMap((i) => LEVELS[i] ?? []);
    for (const level of levels.slice(0, 9)) expect(store().recordWin(level.id, level.minMoves, level.minMoves).biomeSkin).toBeNull();
    const last = levels[9];
    if (!last) throw new Error('no level');
    const before = store().wallet;
    const reward = store().recordWin(last.id, last.minMoves, last.minMoves);
    expect(reward.biomeSkin).toBe('frost');
    // The finale is super hard: its first perfect win pays three times as much, plus the biome bonus.
    expect(reward.coins).toBe(3 * (FIRST_WIN_COINS + PERFECT_BONUS_COINS) + BIOME_COMPLETE_COINS);
    expect(store().wallet).toBe(before + reward.coins);
    expect(store().ownedSkins).toContain('frost');
    expect(store().recordWin(last.id, last.minMoves, last.minMoves).biomeSkin).toBeNull();
  });

  it('finishedBiome only reports the win that completes a biome', () => {
    const levels = (BIOME_SECTIONS[0]?.levelIndices ?? []).flatMap((i) => LEVELS[i] ?? []);
    const nine = done(...first(0, 9));
    const all = done(...first(0, 10));
    const last = levels[9];
    if (!last) throw new Error('no level');
    expect(finishedBiome(last.id, nine, all)).toBe(0);
    expect(finishedBiome(last.id, all, all)).toBeNull();
  });

  it('biome skins cannot be bought, even for free', () => {
    useProgressStore.setState({ wallet: 10_000 });
    expect(store().buySkin('frost', 0)).toBe(false);
    expect(store().ownedSkins).not.toContain('frost');
  });

  it('a player from before biomes has seen every biome already open', () => {
    const migrated = migrateProgress({ completed: done(...first(0, 10), ...first(1, 10)), wallet: 5 });
    expect(migrated.seenBiomes).toBe(3);
    expect(migrated.wallet).toBe(5);
    expect(migrateProgress(undefined).seenBiomes).toBe(1);
  });

  it('a save from the version with lives drops them and keeps the rest', () => {
    const migrated = migrateProgress({ completed: done(...first(0, 3)), wallet: 40, lives: { count: 2, since: 0 } });
    expect(migrated).not.toHaveProperty('lives');
    expect(migrated.wallet).toBe(40);
    expect(Object.keys(migrated.completed)).toHaveLength(3);
  });

  it('remembers the biomes seen, never going back', () => {
    store().markBiomesSeen(3);
    store().markBiomesSeen(2);
    expect(store().seenBiomes).toBe(3);
  });
});
