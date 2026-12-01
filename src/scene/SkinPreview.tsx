import { useEffect, useRef } from 'react';
import type { Group, Mesh } from 'three';

import { scaledStyles } from '../ui/scale';
import { Particles, clearParticles } from './Particles';
import { Canvas, useFrame, useThree } from './r3f';
import { SkinLook } from './SkinLook';
import type { Skin } from './skins';
import { COLORS } from './theme';

function Turntable({ skin }: { skin: Skin }) {
  const group = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const getState = useThree((s) => s.get);

  useEffect(() => {
    getState().camera.lookAt(0, 0.8, 0);
    clearParticles(); // leftovers from a level would float around the preview
  }, [getState]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (group.current) group.current.rotation.y = t * 0.6;
    if (mesh.current) mesh.current.position.y = 1.05 + Math.sin(t * 1.6) * 0.05;
  });

  return (
    <group ref={group}>
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[1.5, 0.3, 1.5]} />
        <meshStandardMaterial color={COLORS.tileLight} roughness={0.9} />
      </mesh>
      <mesh key={skin.id} ref={mesh} position={[0, 1.05, 0]} castShadow>
        <boxGeometry args={[1, 2, 1]} />
        <SkinLook skin={skin} mesh={mesh} />
      </mesh>
    </group>
  );
}

/** A slowly turning block wearing `skin`, with its light and particles, on `background`. */
export function SkinPreview({ skin, background = COLORS.background }: { skin: Skin; background?: string }) {
  return (
    <Canvas style={styles.canvas} shadows camera={{ position: [3.4, 2.6, 3.4], fov: 38 }}>
      <color attach="background" args={[background]} />
      <hemisphereLight args={[COLORS.skyLight, COLORS.groundLight, 1.4]} />
      <directionalLight position={[3, 7, 4]} intensity={2} castShadow />
      <Turntable skin={skin} />
      <Particles />
    </Canvas>
  );
}

const styles = scaledStyles({
  canvas: { height: 230, width: '100%' },
});
