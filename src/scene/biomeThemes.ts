import { BIOMES, type BiomeId } from '../levels/biomes';
import type { Mechanic } from '../levels/mechanics';
import { COLORS } from './theme';

/** Every colour the scene needs; each biome fills all of them. */
export type ScenePalette = { readonly [K in keyof typeof COLORS]: string };

export interface BiomeTheme {
  readonly id: BiomeId;
  readonly palette: ScenePalette;
  /** Background gradient, top of the screen to the bottom. */
  readonly sky: readonly [string, string];
  /** The biome's own mechanic: drawn in its full style here, in the biome's colours everywhere else. */
  readonly signature: Mechanic | null;
}

const palette = (overrides: Partial<ScenePalette>): ScenePalette => ({ ...COLORS, ...overrides });

export const BIOME_THEMES: Readonly<Record<BiomeId, BiomeTheme>> = {
  meadow: {
    id: 'meadow',
    signature: null,
    sky: ['#f6faec', '#d6e8b8'],
    palette: palette({
      background: '#e8f0d8',
      tileLight: '#d4e2b0',
      tileDark: '#c3d59b',
      crumble: '#cbc492',
      crumbleDark: '#8c875c',
      crumbleBase: '#3d3a24',
      goal: '#2b2a1e',
      goalLid: '#8f8a6a',
      socket: '#55553f',
      skyLight: '#fbffef',
      groundLight: '#a8b884',
      sun: '#fff6dc',
    }),
  },
  winter: {
    id: 'winter',
    signature: 'crumble',
    sky: ['#f6fafe', '#c9dbee'],
    palette: palette({
      background: '#e6eef6',
      tileLight: '#f4f8fc',
      tileDark: '#e1eaf4',
      // Cracking ice.
      crumble: '#bfe3f4',
      crumbleDark: '#7db4d2',
      crumbleBase: '#23384a',
      goal: '#1c2834',
      goalLid: '#9fb3c6',
      socket: '#4a5866',
      platform: '#8c6a4a',
      platformTop: '#b08a62',
      rail: '#6f7f8f',
      skyLight: '#f4f9ff',
      groundLight: '#a9bccd',
      sun: '#ffffff',
    }),
  },
  desert: {
    id: 'desert',
    signature: 'coin',
    sky: ['#fdf2d8', '#eec98c'],
    palette: palette({
      background: '#f3e4c4',
      tileLight: '#ecd3a0',
      tileDark: '#dfc189',
      crumble: '#d6b47a',
      crumbleDark: '#a5804a',
      crumbleBase: '#4a3420',
      // A tomb opened by gold.
      goal: '#2a1c10',
      goalLid: '#b98f4c',
      coin: '#f5c52c',
      socket: '#6b5236',
      platform: '#a8743e',
      platformTop: '#c99560',
      rail: '#7d5f40',
      skyLight: '#fff3d8',
      groundLight: '#c8a067',
      sun: '#fff0c8',
    }),
  },
  jungle: {
    id: 'jungle',
    signature: 'switch',
    sky: ['#eef7e6', '#b8d9aa'],
    palette: palette({
      background: '#dcebd4',
      tileLight: '#b9d39a',
      tileDark: '#a6c486',
      crumble: '#a58c5f',
      crumbleDark: '#6e5a3a',
      crumbleBase: '#2c2518',
      goal: '#1d2716',
      goalLid: '#6f8a52',
      // Wooden levers and rope bridges.
      switch: '#9a6436',
      switchLight: '#e0aa62',
      socket: '#4a4632',
      platform: '#9a6a3c',
      platformTop: '#c08a52',
      rail: '#6a5034',
      skyLight: '#f0fbe6',
      groundLight: '#7d9e62',
      sun: '#fff4d0',
    }),
  },
  lagoon: {
    id: 'lagoon',
    signature: 'platform',
    sky: ['#effafb', '#a4d8e0'],
    palette: palette({
      background: '#d6edf0',
      // Sand around the water.
      tileLight: '#f3e6c4',
      tileDark: '#e6d3a6',
      crumble: '#d8c79e',
      crumbleDark: '#a8956a',
      crumbleBase: '#2c4a50',
      goal: '#123038',
      goalLid: '#7fb0b8',
      switch: '#3f8fb0',
      switchLight: '#a8dceb',
      socket: '#3f5f66',
      // Rafts on a water channel.
      platform: '#a87a48',
      platformTop: '#d2a46c',
      rail: '#3aa6b8',
      skyLight: '#f2fdff',
      groundLight: '#8fc7cf',
      sun: '#fffbe8',
    }),
  },
  volcano: {
    id: 'volcano',
    signature: 'rhythm',
    sky: ['#f6e0d4', '#d0907a'],
    palette: palette({
      background: '#ead3c8',
      // Basalt.
      tileLight: '#a08f86',
      tileDark: '#8c7b72',
      crumble: '#7a6058',
      crumbleDark: '#4a3832',
      crumbleBase: '#1e1412',
      goal: '#140c0a',
      goalLid: '#5a4842',
      coin: '#f2b02a',
      // Stones rising out of the lava.
      rhythmA: '#ff6a1f',
      rhythmB: '#ffb02a',
      switch: '#c4452b',
      switchLight: '#ff9a6a',
      socket: '#3a2c28',
      platform: '#6a5a52',
      platformTop: '#8a786e',
      rail: '#4a3a34',
      skyLight: '#ffe8d8',
      groundLight: '#8a5040',
      sun: '#ffd6b0',
    }),
  },
  space: {
    id: 'space',
    signature: 'teleport',
    sky: ['#eceafa', '#aea6dc'],
    palette: palette({
      background: '#d9d5ee',
      // Moon rock.
      tileLight: '#cbc8de',
      tileDark: '#b7b3cd',
      crumble: '#a7a2bf',
      crumbleDark: '#6e6890',
      crumbleBase: '#1c1830',
      goal: '#100c20',
      goalLid: '#6e68a0',
      coin: '#eccb52',
      // Portals.
      teleport: '#7a3fe0',
      teleportGlow: '#cda8ff',
      switch: '#5a6ed0',
      switchLight: '#b4c0ff',
      socket: '#3c3858',
      platform: '#8a86a8',
      platformTop: '#aaa6c8',
      rail: '#5e5a82',
      skyLight: '#f0eeff',
      groundLight: '#8c86b8',
      sun: '#ffffff',
    }),
  },
};

/** The theme of the biome at `biomeIndex` (into BIOMES); the first biome when out of range. */
export function themeOfBiome(biomeIndex: number): BiomeTheme {
  const id = BIOMES[biomeIndex]?.id ?? 'meadow';
  return BIOME_THEMES[id];
}
