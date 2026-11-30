import { useRef } from 'react';
import type { Group } from 'three';

import type { Cell, GameState, Level } from '../game/types';
import { RESTORE_SECONDS, introDelay, popScale } from './motion';
import { useFrame } from './r3f';
import { useBiomeTheme, useSignature } from './BiomeTheme';
import { timeline } from './timeline';

const HOVER = 0.5;
const PICKUP_SECONDS = 0.3;
/** Coins appear a moment after their tile. */
const AFTER_TILE = 0.15;

function Coin({ cell, level, collected, phase }: { cell: Cell; level: Level; collected: boolean; phase: number }) {
  const { palette } = useBiomeTheme();
  const gold = useSignature('coin');
  const group = useRef<Group>(null);
  // Already collected when the scene mounts: start in the final state, no pickup animation.
  const pickedFor = useRef(collected ? PICKUP_SECONDS : 0);

  useFrame(({ clock }, delta) => {
    const node = group.current;
    if (!node) return;
    const now = clock.getElapsedTime();
    node.rotation.y = now * 2.2 + phase;
    if (!collected) {
      pickedFor.current = 0;
      node.visible = true;
      node.position.y = HOVER + Math.sin(now * 2.5 + phase) * 0.06;
      node.scale.setScalar(
        timeline.resetAt > timeline.introAt
          ? popScale(now - timeline.resetAt, RESTORE_SECONDS)
          : popScale(now - timeline.introAt - introDelay(cell, level) - AFTER_TILE),
      );
      return;
    }
    if (pickedFor.current >= PICKUP_SECONDS) {
      node.visible = false;
      return;
    }
    pickedFor.current += Math.min(delta, 1 / 20);
    const t = pickedFor.current / PICKUP_SECONDS;
    node.position.y = HOVER + t * 0.9;
    node.rotation.y += t * 8; // quick spin as it flies off
    node.scale.setScalar(Math.max(0.001, 1 + 0.4 * Math.sin(t * Math.PI) - t));
  });

  return (
    <group ref={group} position={[cell.x, HOVER, cell.z]} scale={0}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.07, 24]} />
        <meshStandardMaterial
          color={palette.coin}
          metalness={gold ? 0.85 : 0.55}
          roughness={gold ? 0.18 : 0.3}
          emissive={palette.coin}
          emissiveIntensity={gold ? 0.3 : 0.15}
        />
      </mesh>
    </group>
  );
}

export function Coins({ level, state }: { level: Level; state: GameState }) {
  return (
    <>
      {level.coins.map((cell, i) => (
        <Coin
          key={`${level.id}:${cell.x},${cell.z}`}
          cell={cell}
          level={level}
          collected={(state.coins & (1 << i)) !== 0}
          phase={i * 1.3}
        />
      ))}
    </>
  );
}
