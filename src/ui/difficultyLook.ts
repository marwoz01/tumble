import type { LevelDifficulty } from '../levels/biomes';

/** How a hard level shows on the map, in the game and on its warning banner (null: a normal level, nothing extra). */
export interface DifficultyLook {
  readonly face: string;
  readonly edge: string;
  readonly icon: string;
}

export const DIFFICULTY_LOOKS: Readonly<Record<LevelDifficulty, DifficultyLook | null>> = {
  normal: null,
  hard: { face: '#e5484d', edge: '#9e2228', icon: '🔥' },
  superHard: { face: '#8b4fe0', edge: '#55259e', icon: '💀' },
};
