import { useRef } from 'react';
import type { Group } from 'three';

import { occupiedCells } from '../game/block';
import type { Direction } from '../game/types';
import { playSound } from '../audio/audio';
import { useGameStore } from '../store/gameStore';
import { popScale } from './motion';
import { useFrame } from './r3f';
import { useBiomeTheme } from './BiomeTheme';

/** Rotation about y that turns the +x-pointing arrow towards a direction. */
const ANGLE: Readonly<Record<Direction, number>> = {
  east: 0,
  north: Math.PI / 2,
  west: Math.PI,
  south: -Math.PI / 2,
};
const STEP: Readonly<Record<Direction, readonly [number, number]>> = {
  east: [1, 0],
  west: [-1, 0],
  north: [0, -1],
  south: [0, 1],
};

/** A golden arrow on the floor next to the block, pointing at the hinted move. */
export function HintArrow() {
  const { palette } = useBiomeTheme();
  const group = useRef<Group>(null);
  const shownFor = useRef(0);

  useFrame(({ clock }, delta) => {
    const node = group.current;
    if (!node) return;
    const { hint, queue, session } = useGameStore.getState();
    if (!hint || hint.kind !== 'move' || queue.length > 0) {
      node.visible = false;
      shownFor.current = 0;
      return;
    }
    if (shownFor.current === 0) playSound('hint');
    shownFor.current += Math.min(delta, 1 / 20);
    const cells = occupiedCells(session.state.block);
    const xs = cells.map((c) => c.x);
    const zs = cells.map((c) => c.z);
    const [dx, dz] = STEP[hint.direction];
    // Just past the edge of the block on the hinted side.
    const edgeX = dx > 0 ? Math.max(...xs) + 0.5 : dx < 0 ? Math.min(...xs) - 0.5 : (Math.min(...xs) + Math.max(...xs)) / 2;
    const edgeZ = dz > 0 ? Math.max(...zs) + 0.5 : dz < 0 ? Math.min(...zs) - 0.5 : (Math.min(...zs) + Math.max(...zs)) / 2;
    const bob = 0.35 + Math.sin(clock.getElapsedTime() * 6) * 0.08;
    node.visible = true;
    node.position.set(edgeX + dx * bob, 0.08, edgeZ + dz * bob);
    node.rotation.set(0, ANGLE[hint.direction], 0);
    node.scale.setScalar(popScale(shownFor.current, 0.3));
  });

  return (
    <group ref={group} visible={false}>
      <mesh position={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.3, 0.06, 0.14]} />
        <meshStandardMaterial color={palette.coin} emissive={palette.coin} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.12, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.35, 1, 1]} castShadow>
        <coneGeometry args={[0.24, 0.26, 4]} />
        <meshStandardMaterial color={palette.coin} emissive={palette.coin} emissiveIntensity={0.35} />
      </mesh>
    </group>
  );
}
