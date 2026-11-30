import { useRef } from 'react';
import type { Group } from 'three';

import { platformCell } from '../game/platforms';
import type { Cell, Level, Platform } from '../game/types';
import { selectShownState, useGameStore } from '../store/gameStore';
import { introDelay, popScale } from './motion';
import { useFrame } from './r3f';
import { useBiomeTheme, useSignature } from './BiomeTheme';
import { timeline } from './timeline';

const TILE_SIZE = 0.94;
const TILE_HEIGHT = 0.3;
/** Rails sit below the tile tops so the empty track reads as a gap with a guide in it. */
const RAIL_Y = -0.36;
const RAIL_GAP = 0.18;

const smoothStep = (t: number) => t * t * (3 - 2 * t);

function Rails({ platform, level }: { platform: Platform; level: Level }) {
  const { palette } = useBiomeTheme();
  const water = useSignature('platform');
  const group = useRef<Group>(null);
  const first = platform.track[0];
  const last = platform.track[platform.track.length - 1];
  useFrame(({ clock }) => {
    if (first) group.current?.scale.setScalar(popScale(clock.getElapsedTime() - timeline.introAt - introDelay(first, level)));
  });
  if (!first || !last) return null;
  const across = first.z === last.z;
  const length = Math.abs(last.x - first.x) + Math.abs(last.z - first.z) + 0.8;
  const centre: Cell = { x: (first.x + last.x) / 2, z: (first.z + last.z) / 2 };
  const railSize: [number, number, number] = across ? [length, 0.05, 0.05] : [0.05, 0.05, length];
  return (
    <group ref={group} position={[centre.x, RAIL_Y, centre.z]} scale={0}>
      {[-RAIL_GAP, RAIL_GAP].map((offset) => (
        <mesh key={offset} position={across ? [0, 0, offset] : [offset, 0, 0]} receiveShadow>
          <boxGeometry args={railSize} />
          {water ? (
            <meshStandardMaterial color={palette.rail} roughness={0.08} metalness={0.1} transparent opacity={0.75} />
          ) : (
            <meshStandardMaterial color={palette.rail} roughness={0.5} metalness={0.4} />
          )}
        </mesh>
      ))}
      {platform.track.map((cell) => (
        <mesh key={`${cell.x},${cell.z}`} position={[cell.x - centre.x, -0.04, cell.z - centre.z]} receiveShadow>
          <boxGeometry args={across ? [0.1, 0.04, 0.62] : [0.62, 0.04, 0.1]} />
          <meshStandardMaterial color={palette.socket} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Ferry({ platform, index, level }: { platform: Platform; index: number; level: Level }) {
  const { palette } = useBiomeTheme();
  const raft = useSignature('platform');
  const group = useRef<Group>(null);
  const start = platformCell(platform, false);

  useFrame(({ clock }) => {
    const node = group.current;
    if (!node) return;
    const now = clock.getElapsedTime();
    const store = useGameStore.getState();
    const head = store.queue[0];
    const bit = 1 << index;
    const shownFar = (selectShownState(store).ferried & bit) !== 0;
    let cell: Cell = platformCell(platform, shownFar);
    if (head && head.carried && ((head.from.ferried ^ head.to.ferried) & bit) !== 0 && timeline.carry.eventId === head.id) {
      const t = smoothStep(Math.min(1, Math.max(0, (now - timeline.carry.at) / timeline.carry.seconds)));
      const from = platformCell(platform, (head.from.ferried & bit) !== 0);
      const to = platformCell(platform, (head.to.ferried & bit) !== 0);
      cell = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t };
    }
    node.position.set(cell.x, 0, cell.z);
    node.scale.setScalar(popScale(now - timeline.introAt - introDelay(start, level)));
  });

  return (
    <group ref={group} position={[start.x, 0, start.z]} scale={0}>
      <mesh position={[0, -TILE_HEIGHT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[TILE_SIZE, TILE_HEIGHT, TILE_SIZE]} />
        <meshStandardMaterial color={palette.platform} roughness={raft ? 0.9 : 0.6} />
      </mesh>
      {/* Lighter inset on top so the platform stands out from the floor. */}
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[TILE_SIZE * 0.7, 0.012, TILE_SIZE * 0.7]} />
        <meshStandardMaterial color={palette.platformTop} roughness={raft ? 0.85 : 0.5} />
      </mesh>
    </group>
  );
}

/** Platforms on their rails. A platform glides along with the block it carries. */
export function Platforms({ level }: { level: Level }) {
  return (
    <>
      {level.platforms.map((platform, i) => {
        const key = `${level.id}:${i}`;
        return (
          <group key={key}>
            <Rails platform={platform} level={level} />
            <Ferry platform={platform} index={i} level={level} />
          </group>
        );
      })}
    </>
  );
}
