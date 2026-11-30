import { useMemo, useRef } from 'react';
import { Color, type Group, type Mesh, type MeshStandardMaterial } from 'three';

import { isPresent } from '../game/tiles';
import type { Cell, Level, TileKind } from '../game/types';
import { selectTargetState, useGameStore } from '../store/gameStore';
import { introDelay, popScale } from './motion';
import { useFrame } from './r3f';
import { useBiomeTheme, useSignature } from './BiomeTheme';
import { timeline } from './timeline';

const TILE_SIZE = 0.94;
const TILE_HEIGHT = 0.3;
/** How long a tile takes to rise or sink. Rhythm tiles move while the block rolls. */
const SHIFT_SECONDS = 0.16;
/** Bridges flip once the block has landed on the button. */
const BRIDGE_DELAY = 0.15;
/** A gone tile stays visible as a low, dark, smaller inlay so the player can plan ahead. */
const GONE_HEIGHT = 0.05;
const GONE_SIZE = 0.7;

type ShiftingKind = 'rhythmA' | 'rhythmB' | 'bridgeOn' | 'bridgeOff';

const BASE_COLOR: Readonly<Record<ShiftingKind, 'rhythmA' | 'rhythmB' | 'switch'>> = {
  rhythmA: 'rhythmA',
  rhythmB: 'rhythmB',
  bridgeOn: 'switch',
  bridgeOff: 'switch',
};

const isShifting = (kind: TileKind): kind is ShiftingKind =>
  kind === 'rhythmA' || kind === 'rhythmB' || kind === 'bridgeOn' || kind === 'bridgeOff';

const smooth = (t: number) => t * t * (3 - 2 * t);

function ShiftingTile({ cell, kind, level }: { cell: Cell; kind: ShiftingKind; level: Level }) {
  const { palette } = useBiomeTheme();
  const lava = useSignature('rhythm') && !(kind === 'bridgeOn' || kind === 'bridgeOff');
  const wood = useSignature('switch') && (kind === 'bridgeOn' || kind === 'bridgeOff');
  const group = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const colors = useMemo(() => {
    const up = new Color(palette[BASE_COLOR[kind]]);
    return { up, down: up.clone().lerp(new Color(palette.socket), 0.6) };
  }, [kind, palette]);
  /** 1 = solid, 0 = gone. Null until the first frame, which starts in the current state. */
  const amount = useRef<number | null>(null);
  const wanted = useRef(1);
  const changedAt = useRef(-Infinity);
  const isBridge = kind === 'bridgeOn' || kind === 'bridgeOff';

  useFrame(({ clock }, delta) => {
    const node = group.current;
    const tile = mesh.current;
    const paint = material.current;
    if (!node || !tile || !paint) return;
    const now = clock.getElapsedTime();
    const target = isPresent(level, selectTargetState(useGameStore.getState()), kind, cell.x, cell.z) ? 1 : 0;
    if (target !== wanted.current) {
      wanted.current = target;
      changedAt.current = now;
    }
    if (amount.current === null) amount.current = target;
    if (!isBridge || now - changedAt.current >= BRIDGE_DELAY) {
      const stepSize = Math.min(delta, 1 / 20) / SHIFT_SECONDS;
      amount.current += Math.max(-stepSize, Math.min(stepSize, target - amount.current));
    }

    node.scale.setScalar(popScale(now - timeline.introAt - introDelay(cell, level)));
    const e = smooth(amount.current);
    const height = GONE_HEIGHT + (TILE_HEIGHT - GONE_HEIGHT) * e;
    const size = GONE_SIZE + (1 - GONE_SIZE) * e;
    const top = -(TILE_HEIGHT - GONE_HEIGHT) * (1 - e);
    tile.scale.set(size, height / TILE_HEIGHT, size);
    tile.position.y = top - height / 2;
    paint.color.lerpColors(colors.down, colors.up, e);
    if (lava) paint.emissiveIntensity = 0.75 * e;
  });

  return (
    <group ref={group} position={[cell.x, 0, cell.z]} scale={0}>
      <mesh ref={mesh} position={[0, -TILE_HEIGHT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[TILE_SIZE, TILE_HEIGHT, TILE_SIZE]} />
        <meshStandardMaterial
          ref={material}
          color={palette[BASE_COLOR[kind]]}
          emissive={lava ? palette[BASE_COLOR[kind]] : '#000000'}
          emissiveIntensity={0}
          roughness={wood ? 0.95 : lava ? 0.5 : 0.7}
        />
      </mesh>
    </group>
  );
}

/** Rhythm tiles and bridges: they rise when solid and sink to a dark inlay when gone. */
export function ShiftingTiles({ level }: { level: Level }) {
  const tiles = useMemo(() => {
    const found: { cell: Cell; kind: ShiftingKind }[] = [];
    level.tiles.forEach((row, z) =>
      row.forEach((tile, x) => {
        if (isShifting(tile.kind)) found.push({ cell: { x, z }, kind: tile.kind });
      }),
    );
    return found;
  }, [level]);

  return (
    <>
      {tiles.map(({ cell, kind }) => (
        <ShiftingTile key={`${level.id}:${cell.x},${cell.z}`} cell={cell} kind={kind} level={level} />
      ))}
    </>
  );
}
