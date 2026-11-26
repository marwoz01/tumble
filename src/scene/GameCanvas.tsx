import { StyleSheet } from 'react-native';

import type { Level } from '../game/types';
import { Block } from './Block';
import { Board } from './Board';
import { CameraRig, type ViewInsets } from './CameraRig';
import { Director } from './Director';
import { HintArrow } from './HintArrow';
import { Lights } from './Lights';
import { Particles } from './Particles';
import { Canvas } from './r3f';
import { COLORS } from './theme';

export function GameCanvas({ level, insets }: { level: Level; insets: ViewInsets }) {
  return (
    <Canvas style={styles.canvas} orthographic shadows="percentage" camera={{ position: [10, 12, 10], zoom: 40 }}>
      {/* Director first: its frame callback updates the timeline the pieces read. */}
      <Director />
      <color attach="background" args={[COLORS.background]} />
      <CameraRig level={level} insets={insets} />
      <Lights level={level} />
      <Board level={level} />
      <Block />
      <HintArrow />
      <Particles />
    </Canvas>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1 },
});
