import { parseLevelOrThrow, type LevelSource } from '../game/parser';
import type { Level } from '../game/types';
import type { Localized } from '../i18n/language';
import { BIOMES, levelDifficulty, type BiomeId, type LevelDifficulty } from './biomes';
import { BOARDS } from './levels';

function board(id: string): LevelSource {
  const source = BOARDS.get(id);
  if (!source) throw new Error(`biomes.ts names an unknown level: ${id}`);
  return source;
}

/** The boards that are played, in play order: biome after biome. */
export const LEVEL_SOURCES: readonly LevelSource[] = BIOMES.flatMap((biome) => biome.levelIds.map(board));

/** Every level in play order, across biomes. */
export const LEVELS: readonly Level[] = LEVEL_SOURCES.map(parseLevelOrThrow);

export interface BiomeSection {
  readonly id: BiomeId;
  readonly name: Localized;
  /** Indices into LEVELS, in play order. */
  readonly levelIndices: readonly number[];
}

export const BIOME_SECTIONS: readonly BiomeSection[] = (() => {
  let next = 0;
  return BIOMES.map((biome) => {
    const levelIndices = biome.levelIds.map(() => next++);
    return { id: biome.id, name: biome.name, levelIndices };
  });
})();

/** Which biome (index into BIOMES) a level index belongs to. */
export function biomeIndexOfLevel(levelIndex: number): number {
  return Math.max(0, BIOME_SECTIONS.findIndex((section) => section.levelIndices.includes(levelIndex)));
}

export function levelIndexById(id: string): number {
  return LEVELS.findIndex((level) => level.id === id);
}

/** How hard a level (index into LEVELS) is announced to be. */
export function difficultyOfLevel(levelIndex: number): LevelDifficulty {
  const biome = biomeIndexOfLevel(levelIndex);
  const position = BIOME_SECTIONS[biome]?.levelIndices.indexOf(levelIndex) ?? -1;
  return levelDifficulty(biome, position);
}
