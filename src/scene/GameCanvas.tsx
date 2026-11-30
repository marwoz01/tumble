import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import type { Level } from '../game/types';
import { biomeIndexOfLevel } from '../levels';
import { useGameStore } from '../store/gameStore';
import { BiomeThemeProvider, SkyBackground } from './BiomeTheme';
import { themeOfBiome } from './biomeThemes';
import { Block } from './Block';
import { Board } from './Board';
import { CameraRig, type ViewInsets } from './CameraRig';
import { levelFootprint } from './decorationLayout';
import { Decorations } from './Decorations';
import { Director } from './Director';
import { HintArrow } from './HintArrow';
import { Lights } from './Lights';
import { Particles } from './Particles';
import { Canvas } from './r3f';
import { Weather } from './Weather';

/** The game scene, dressed in the biome of the level being played. */
export function GameCanvas({ level, insets }: { level: Level; insets: ViewInsets }) {
  const theme = themeOfBiome(biomeIndexOfLevel(useGameStore((s) => s.levelIndex)));
  const footprint = useMemo(() => levelFootprint(level), [level]);
  const weather = useMemo(
    () => ({ x0: -3, x1: level.width + 2, y0: -1.5, y1: 4.5, z0: -3, z1: level.depth + 2 }),
    [level.width, level.depth],
  );
  return (
    <Canvas style={styles.canvas} orthographic shadows="percentage" camera={{ position: [10, 12, 10], zoom: 40 }}>
      {/* The theme is provided inside the Canvas, so the scene never relies on R3F bridging React context. */}
      <BiomeThemeProvider theme={theme}>
        {/* Director first: its frame callback updates the timeline the pieces read. */}
        <Director />
        <SkyBackground />
        <CameraRig level={level} insets={insets} />
        <Lights level={level} />
        <Board level={level} />
        <Decorations footprint={footprint} level={level} />
        <Weather box={weather} />
        <Block />
        <HintArrow />
        <Particles />
      </BiomeThemeProvider>
    </Canvas>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1 },
});
