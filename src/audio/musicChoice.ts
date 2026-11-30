import { BIOMES, type BiomeId } from '../levels/biomes';
import { biomeIndexOfLevel } from '../levels';
import type { Screen } from '../store/gameStore';
import { furthestOpenBiome, type LevelProgress } from '../store/progressStore';

/**
 * Which biome's music plays: the biome of the level in a game, the biome whose levels are on screen
 * on the level map, and the biome the player has reached everywhere else.
 */
export function musicBiomeFor(
  screen: Screen,
  levelIndex: number,
  biomeIndex: number,
  completed: Readonly<Record<string, LevelProgress>>,
): BiomeId {
  const index =
    screen === 'game' ? biomeIndexOfLevel(levelIndex) : screen === 'levels' ? biomeIndex : furthestOpenBiome(completed);
  return BIOMES[index]?.id ?? 'meadow';
}
