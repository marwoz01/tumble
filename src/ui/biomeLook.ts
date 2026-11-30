import type { BiomeId } from '../levels/biomes';

/** How a biome looks in the menus: banner colour and the tint of its level map. Its pictures are in biomeArt.ts. */
export interface BiomeLook {
  readonly accent: string;
  readonly tint: string;
}

export const BIOME_LOOKS: Readonly<Record<BiomeId, BiomeLook>> = {
  meadow: { accent: '#6fa83f', tint: '#e6f0d6' },
  winter: { accent: '#5a93cf', tint: '#e3edf6' },
  desert: { accent: '#d29a3a', tint: '#f4e5c6' },
  jungle: { accent: '#3f8f5a', tint: '#d7ead2' },
  lagoon: { accent: '#2b9fb2', tint: '#d5edf0' },
  volcano: { accent: '#c4452b', tint: '#f1d9cf' },
  space: { accent: '#6b5bc4', tint: '#ddd9f0' },
};
