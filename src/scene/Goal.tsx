import { useRef } from 'react';
import { DoubleSide, type Group, type Mesh, type MeshBasicMaterial } from 'three';

import type { Level } from '../game/types';
import { easeOutCubic, introDelay, popScale } from './motion';
import { useFrame } from './r3f';
import { useBiomeTheme, useSignature } from './BiomeTheme';
import { timeline } from './timeline';

const TILE_SIZE = 0.94;
const TILE_HEIGHT = 0.3;
/** The goal sits a little lower than the floor so it reads as a hole. */
const GOAL_DROP = 0.05;
const LID_OPEN_SECONDS = 0.4;
const RING_SECONDS = 1.1;

/** The hole, a stone lid with a coin mark while coins remain, and a light ring when the level is won. */
export function Goal({ level, open }: { level: Level; open: boolean }) {
  const { palette } = useBiomeTheme();
  const tomb = useSignature('coin');
  const root = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const ringMaterial = useRef<MeshBasicMaterial>(null);
  // Already open when the scene mounts: start in the final state, no lid animation.
  const openedFor = useRef(open ? LID_OPEN_SECONDS : 0);
  const { x, z } = level.goal;

  useFrame(({ clock }, delta) => {
    const now = clock.getElapsedTime();
    root.current?.scale.setScalar(popScale(now - timeline.introAt - introDelay(level.goal, level)));

    const lidNode = lid.current;
    if (lidNode) {
      if (!open) {
        openedFor.current = 0;
        lidNode.visible = true;
        lidNode.position.y = 0;
        lidNode.scale.setScalar(1);
      } else if (openedFor.current >= LID_OPEN_SECONDS) {
        lidNode.visible = false;
      } else {
        openedFor.current += Math.min(delta, 1 / 20);
        const t = openedFor.current / LID_OPEN_SECONDS;
        lidNode.position.y = -0.35 * t;
        lidNode.rotation.y = t * Math.PI; // twists open
        lidNode.scale.setScalar(1 - 0.6 * t);
      }
    }

    const ringNode = ring.current;
    const material = ringMaterial.current;
    if (ringNode && material) {
      const t = (now - timeline.winAt) / RING_SECONDS;
      ringNode.visible = t >= 0 && t < 1;
      if (ringNode.visible) {
        const e = easeOutCubic(t);
        ringNode.position.y = 0.1 + e * 2.2;
        ringNode.scale.setScalar(0.6 + e * 1.6);
        material.opacity = 0.85 * (1 - t);
      }
    }
  });

  return (
    <group ref={root} position={[x, 0, z]} scale={0}>
      <mesh position={[0, -TILE_HEIGHT / 2 - GOAL_DROP, 0]} receiveShadow>
        <boxGeometry args={[TILE_SIZE, TILE_HEIGHT, TILE_SIZE]} />
        <meshStandardMaterial color={palette.goal} roughness={1} />
      </mesh>
      {level.coins.length > 0 && (
        <group ref={lid}>
          <mesh position={[0, -0.04, 0]} receiveShadow>
            <boxGeometry args={[TILE_SIZE * 0.96, 0.08, TILE_SIZE * 0.96]} />
            <meshStandardMaterial color={palette.goalLid} roughness={tomb ? 0.7 : 0.9} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.03, 24]} />
            <meshStandardMaterial color={palette.coin} metalness={tomb ? 0.9 : 0.5} roughness={tomb ? 0.15 : 0.35} />
          </mesh>
        </group>
      )}
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.42, 0.55, 40]} />
        <meshBasicMaterial ref={ringMaterial} color={palette.coin} transparent depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}
