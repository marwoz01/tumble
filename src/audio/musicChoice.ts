import { BIOMES, type BiomeId } from '../levels/biomes';
import { biomeIndexOfLevel } from '../levels';
import type { Screen } from '../store/gameStore';
import { furthestOpenBiome, type LevelProgress } from '../store/progressStore';

/**
 * Which biome's music plays. In a game: the biome of the level. In the menus the music never changes: whatever is
 * playing keeps playing, so browsing maps does not flip tracks; before anything plays, the biome the player reached.
 */
export function musicBiomeFor(
  screen: Screen,
  levelIndex: number,
  playing: BiomeId | null,
  completed: Readonly<Record<string, LevelProgress>>,
): BiomeId {
  if (screen === 'game') return BIOMES[biomeIndexOfLevel(levelIndex)]?.id ?? 'meadow';
  return playing ?? BIOMES[furthestOpenBiome(completed)]?.id ?? 'meadow';
}
