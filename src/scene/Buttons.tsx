import { useRef } from 'react';
import type { Group } from 'three';

import { occupiedCells } from '../game/block';
import type { Cell, Level } from '../game/types';
import { selectShownState, useGameStore } from '../store/gameStore';
import { introDelay, popScale } from './motion';
import { useFrame } from './r3f';
import { useBiomeTheme, useSignature } from './BiomeTheme';
import { timeline } from './timeline';

const AFTER_TILE = 0.1;
const UP = 0.05;
const DOWN = -0.05;
const PRESS_SPEED = 0.6;

function Button({ cell, level }: { cell: Cell; level: Level }) {
  const { palette } = useBiomeTheme();
  const wood = useSignature('switch');
  const group = useRef<Group>(null);
  const cap = useRef<Group>(null);

  useFrame(({ clock }, delta) => {
    const now = clock.getElapsedTime();
    group.current?.scale.setScalar(popScale(now - timeline.introAt - introDelay(cell, level) - AFTER_TILE));
    const node = cap.current;
    if (!node) return;
    const { block } = selectShownState(useGameStore.getState());
    const pressed = occupiedCells(block).some((c) => c.x === cell.x && c.z === cell.z);
    const target = pressed ? DOWN : UP;
    const stepSize = Math.min(delta, 1 / 20) * PRESS_SPEED;
    node.position.y += Math.max(-stepSize, Math.min(stepSize, target - node.position.y));
  });

  return (
    <group ref={group} position={[cell.x, 0, cell.z]} scale={0}>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <cylinderGeometry args={[0.36, 0.38, 0.03, 32]} />
        <meshStandardMaterial color={palette.socket} roughness={0.9} />
      </mesh>
      <group ref={cap} position={[0, UP, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.3, 0.1, 32]} />
          <meshStandardMaterial color={palette.switch} roughness={wood ? 0.9 : 0.45} metalness={wood ? 0 : 0.1} />
        </mesh>
        <mesh position={[0, 0.051, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.005, 24]} />
          <meshStandardMaterial color={palette.switchLight} emissive={palette.switchLight} emissiveIntensity={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/** Buttons that flip the bridges; the cap sinks while the block rests on it. */
export function Buttons({ level }: { level: Level }) {
  return (
    <>
      {level.buttons.map((cell) => (
        <Button key={`${level.id}:${cell.x},${cell.z}`} cell={cell} level={level} />
      ))}
    </>
  );
}
