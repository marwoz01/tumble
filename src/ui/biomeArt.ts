import type { ImageSourcePropType } from 'react-native';

import frames from '../../assets/biomes/frames.json';
import islandShadow from '../../assets/biomes/island-shadow.png';
import meadowIsland from '../../assets/biomes/meadow-island.png';
import meadowProp0 from '../../assets/biomes/meadow-prop-0.png';
import meadowProp1 from '../../assets/biomes/meadow-prop-1.png';
import meadowProp2 from '../../assets/biomes/meadow-prop-2.png';
import meadowProp3 from '../../assets/biomes/meadow-prop-3.png';
import winterIsland from '../../assets/biomes/winter-island.png';
import winterProp0 from '../../assets/biomes/winter-prop-0.png';
import winterProp1 from '../../assets/biomes/winter-prop-1.png';
import winterProp2 from '../../assets/biomes/winter-prop-2.png';
import winterProp3 from '../../assets/biomes/winter-prop-3.png';
import desertIsland from '../../assets/biomes/desert-island.png';
import desertProp0 from '../../assets/biomes/desert-prop-0.png';
import desertProp1 from '../../assets/biomes/desert-prop-1.png';
import desertProp2 from '../../assets/biomes/desert-prop-2.png';
import desertProp3 from '../../assets/biomes/desert-prop-3.png';
import jungleIsland from '../../assets/biomes/jungle-island.png';
import jungleProp0 from '../../assets/biomes/jungle-prop-0.png';
import jungleProp1 from '../../assets/biomes/jungle-prop-1.png';
import jungleProp2 from '../../assets/biomes/jungle-prop-2.png';
import jungleProp3 from '../../assets/biomes/jungle-prop-3.png';
import lagoonIsland from '../../assets/biomes/lagoon-island.png';
import lagoonProp0 from '../../assets/biomes/lagoon-prop-0.png';
import lagoonProp1 from '../../assets/biomes/lagoon-prop-1.png';
import lagoonProp2 from '../../assets/biomes/lagoon-prop-2.png';
import lagoonProp3 from '../../assets/biomes/lagoon-prop-3.png';
import volcanoIsland from '../../assets/biomes/volcano-island.png';
import volcanoProp0 from '../../assets/biomes/volcano-prop-0.png';
import volcanoProp1 from '../../assets/biomes/volcano-prop-1.png';
import volcanoProp2 from '../../assets/biomes/volcano-prop-2.png';
import volcanoProp3 from '../../assets/biomes/volcano-prop-3.png';
import spaceIsland from '../../assets/biomes/space-island.png';
import spaceProp0 from '../../assets/biomes/space-prop-0.png';
import spaceProp1 from '../../assets/biomes/space-prop-1.png';
import spaceProp2 from '../../assets/biomes/space-prop-2.png';
import spaceProp3 from '../../assets/biomes/space-prop-3.png';
import type { BiomeId } from '../levels/biomes';

/**
 * The biome pictures of the menus, rendered from the game's own models by `npm run art` (scripts/biomeArt.ts):
 * every biome as a floating island, and four of its decorations on their floating slabs.
 */
export interface BiomeArt {
  readonly island: ImageSourcePropType;
  readonly props: readonly ImageSourcePropType[];
}

export const BIOME_ART: Readonly<Record<BiomeId, BiomeArt>> = {
  meadow: { island: meadowIsland, props: [meadowProp0, meadowProp1, meadowProp2, meadowProp3] },
  winter: { island: winterIsland, props: [winterProp0, winterProp1, winterProp2, winterProp3] },
  desert: { island: desertIsland, props: [desertProp0, desertProp1, desertProp2, desertProp3] },
  jungle: { island: jungleIsland, props: [jungleProp0, jungleProp1, jungleProp2, jungleProp3] },
  lagoon: { island: lagoonIsland, props: [lagoonProp0, lagoonProp1, lagoonProp2, lagoonProp3] },
  volcano: { island: volcanoIsland, props: [volcanoProp0, volcanoProp1, volcanoProp2, volcanoProp3] },
  space: { island: spaceIsland, props: [spaceProp0, spaceProp1, spaceProp2, spaceProp3] },
};

export { islandShadow };

/** Widths (points, before tablet scaling) the pictures are shown at: islands on the world map and at the foot of a
 * level map, decorations beside the level path. The preloader decodes them at exactly these sizes. */
export const WORLD_ISLAND_WIDTH = 184;
export const MAP_ISLAND_WIDTH = 220;
export const MAP_PROP_WIDTH = 70;

/** A picture shown `width` points wide: its height, and where its anchor lands (points from its top left corner). */
export interface PicturePlace {
  readonly width: number;
  readonly height: number;
  readonly anchorX: number;
  readonly anchorY: number;
}

function place(frame: { width: number; height: number; originX: number; originY: number }, width: number): PicturePlace {
  const k = width / frame.width;
  return { width, height: frame.height * k, anchorX: frame.originX * k, anchorY: frame.originY * k };
}

/** An island `width` points wide; the anchor is the middle of the island, at the height of its tiles' tops. */
export const islandPlace = (width: number): PicturePlace => place(frames.island, width);

/** Where the player's block stands on a biome's island `width` points wide (points from the picture's top left). */
export function islandStand(biome: BiomeId, width: number): { x: number; y: number } {
  const [x = 0, y = 0] = frames.stands[biome];
  const k = width / frames.island.width;
  return { x: x * k, y: y * k };
}

/** A decoration `width` points wide; the anchor is the top of its slab. */
export const propPlace = (width: number): PicturePlace => place(frames.prop, width);

/** Height of the island shadow picture per point of its width. */
export const SHADOW_ASPECT = frames.shadow.height / frames.shadow.width;
