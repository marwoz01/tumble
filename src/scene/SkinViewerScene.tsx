import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import type { Group, Mesh } from 'three';

import { Particles, clearParticles } from './Particles';
import { Canvas, useFrame, useThree } from './r3f';
import { SkinLook } from './SkinLook';
import { stepSpin, type ViewerSpin } from './skinViewerMotion';
import type { Skin } from './skins';
import { COLORS } from './theme';

function Showcase({ skin, spin }: { skin: Skin; spin: ViewerSpin }) {
  const tilt = useRef<Group>(null);
  const turn = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const getState = useThree((s) => s.get);

  useEffect(() => {
    getState().camera.lookAt(0, 0.9, 0);
    clearParticles();
  }, [getState]);

  useFrame(({ clock }, delta) => {
    stepSpin(spin, Math.min(delta, 0.1));
    if (tilt.current) tilt.current.rotation.x = spin.pitch;
    if (turn.current) turn.current.rotation.y = spin.yaw;
    if (mesh.current) mesh.current.position.y = 1.05 + Math.sin(clock.getElapsedTime() * 1.6) * 0.05;
  });

  return (
    <group position={[0, 0.9, 0]}>
      <group ref={tilt}>
        <group ref={turn} position={[0, -0.9, 0]}>
          <mesh position={[0, -0.15, 0]} receiveShadow>
            <boxGeometry args={[1.5, 0.3, 1.5]} />
            <meshStandardMaterial color={COLORS.tileLight} roughness={0.9} />
          </mesh>
          <mesh key={skin.id} ref={mesh} position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[1, 2, 1]} />
            <SkinLook skin={skin} mesh={mesh} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * The skin viewer's stage: the block wearing `skin`, big, turned by `spin` (which the viewer's drag gesture moves).
 * The light stays put while the block turns, so the skin shows all its sides.
 */
export function SkinViewerScene({ skin, spin }: { skin: Skin; spin: ViewerSpin }) {
  return (
    <Canvas style={StyleSheet.absoluteFill} shadows camera={{ position: [0, 2.6, 8.6], fov: 32 }}>
      <color attach="background" args={[COLORS.background]} />
      <hemisphereLight args={[COLORS.skyLight, COLORS.groundLight, 1.4]} />
      <directionalLight position={[3, 7, 4]} intensity={2} castShadow />
      <Showcase skin={skin} spin={spin} />
      <Particles />
    </Canvas>
  );
}
