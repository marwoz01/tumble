import { memo } from 'react';
import { Image, View } from 'react-native';

import { BIOME_ART, MAP_ISLAND_WIDTH, MAP_PROP_WIDTH, SHADOW_ASPECT, WORLD_ISLAND_WIDTH, islandPlace, islandShadow, propPlace } from './biomeArt';
import { sc, scaledStyles } from './scale';

const WORLD = islandPlace(sc(WORLD_ISLAND_WIDTH));
const MAP = islandPlace(sc(MAP_ISLAND_WIDTH));
const PROP = propPlace(sc(MAP_PROP_WIDTH));
const SHADOWS = [WORLD.width * 0.5, MAP.width * 0.5];

/**
 * Every biome picture of the menus, loaded once at start and kept: invisible, off screen, at the exact sizes the maps
 * show them, so islands and decorations are already decoded when a map opens instead of popping in a moment later.
 * Mounted once at the root, outside the screens, so it never unmounts.
 */
export const ArtPreloader = memo(function ArtPreloader() {
  return (
    <View style={styles.hidden} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Object.values(BIOME_ART).map((art, i) => (
        <View key={i}>
          <Image source={art.island} fadeDuration={0} style={{ width: WORLD.width, height: WORLD.height }} />
          <Image source={art.island} fadeDuration={0} style={{ width: MAP.width, height: MAP.height }} />
          {art.props.map((prop, j) => (
            <Image key={j} source={prop} fadeDuration={0} style={{ width: PROP.width, height: PROP.height }} />
          ))}
        </View>
      ))}
      {SHADOWS.map((width) => (
        <Image key={width} source={islandShadow} fadeDuration={0} style={{ width, height: width * SHADOW_ASPECT }} />
      ))}
    </View>
  );
});

const styles = scaledStyles({
  // Laid out (so the images load and decode) but far off screen and fully transparent.
  hidden: { position: 'absolute', left: -10000, top: 0, opacity: 0 },
});
