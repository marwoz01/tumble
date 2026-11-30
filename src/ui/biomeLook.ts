import type { BiomeId } from '../levels/biomes';

/** How a biome looks in the menus: banner colour, the tint of its stretch of the map and the pictures along it. */
export interface BiomeLook {
  readonly accent: string;
  readonly tint: string;
  /** Pictures placed beside the path (system emoji, so they look native on every platform). */
  readonly decorations: readonly string[];
}

export const BIOME_LOOKS: Readonly<Record<BiomeId, BiomeLook>> = {
  meadow: { accent: '#6fa83f', tint: '#e6f0d6', decorations: ['🌼', '🌳', '🦋', '🌷', '🍄'] },
  winter: { accent: '#5a93cf', tint: '#e3edf6', decorations: ['🌲', '⛄', '❄️', '🏔️', '🐧'] },
  desert: { accent: '#d29a3a', tint: '#f4e5c6', decorations: ['🌵', '🐪', '☀️', '🏜️', '🦂'] },
  jungle: { accent: '#3f8f5a', tint: '#d7ead2', decorations: ['🌿', '🐒', '🦜', '🍌', '🐸'] },
  lagoon: { accent: '#2b9fb2', tint: '#d5edf0', decorations: ['🌴', '🐚', '🐠', '🦀', '🌊'] },
  volcano: { accent: '#c4452b', tint: '#f1d9cf', decorations: ['🌋', '🔥', '🪨', '🦎', '💥'] },
  space: { accent: '#6b5bc4', tint: '#ddd9f0', decorations: ['🪐', '⭐', '🚀', '🌙', '☄️'] },
};
