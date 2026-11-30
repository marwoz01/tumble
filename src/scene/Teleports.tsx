import { useRef } from 'react';
import type { Group, MeshStandardMaterial } from 'three';

import type { Cell, Level } from '../game/types';
import { introDelay, popScale } from './motion';
import { useFrame } from './r3f';
import { useBiomeTheme, useSignature } from './BiomeTheme';
import { timeline } from './timeline';

/** Seconds after its tile appears. */
const AFTER_TILE = 0.1;

function Pad({ cell, level, phase }: { cell: Cell; level: Level; phase: number }) {
  const { palette } = useBiomeTheme();
  const portal = useSignature('teleport');
  const group = useRef<Group>(null);
  const ring = useRef<Group>(null);
  const glow = useRef<MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime();
    group.current?.scale.setScalar(popScale(now - timeline.introAt - introDelay(cell, level) - AFTER_TILE));
    if (ring.current) {
      ring.current.rotation.y = now * 1.6 + phase;
      ring.current.position.y = 0.05 + Math.sin(now * 3 + phase) * 0.02;
    }
    if (glow.current) glow.current.emissiveIntensity = (portal ? 1.1 : 0.55) + (portal ? 0.5 : 0.35) * Math.sin(now * 4 + phase);
  });

  return (
    <group ref={group} position={[cell.x, 0, cell.z]} scale={0}>
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.02, 32]} />
        <meshStandardMaterial ref={glow} color={palette.teleportGlow} emissive={palette.teleport} emissiveIntensity={0.6} />
      </mesh>
      <group ref={ring}>
        {/* A ring of four little stones, so its turning is visible from above. */}
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[Math.cos((i * Math.PI) / 2) * 0.36, 0, Math.sin((i * Math.PI) / 2) * 0.36]}
            rotation={[0, -(i * Math.PI) / 2, 0]}
            castShadow
          >
            <boxGeometry args={[0.08, 0.06, 0.2]} />
            <meshStandardMaterial
              color={palette.teleport}
              roughness={portal ? 0.2 : 0.4}
              metalness={portal ? 0.6 : 0.2}
              emissive={portal ? palette.teleportGlow : '#000000'}
              emissiveIntensity={portal ? 0.4 : 0}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The linked teleport pads: a glowing disc in a slowly turning ring. */
export function Teleports({ level }: { level: Level }) {
  return (
    <>
      {level.teleports.map((cell, i) => (
        <Pad key={`${level.id}:${cell.x},${cell.z}`} cell={cell} level={level} phase={i * Math.PI} />
      ))}
    </>
  );
}
