import { useMemo, useRef } from 'react';
import { Color, type Group, type Mesh } from 'three';

import type { Cell, GameState, Level } from '../game/types';
import { RESTORE_SECONDS, cellRandom, introDelay, popScale } from './motion';
import { useFrame } from './r3f';
import { useBiomeTheme, useSignature } from './BiomeTheme';
import type { ScenePalette } from './biomeThemes';
import { timeline } from './timeline';

const FALL_SECONDS = 0.9;
const BASE_Y = -0.27;
/** Half the tile footprint, matching the floor tiles. */
const HALF = 0.47;
/** Width of the cracks between fragments. */
const CRACK = 0.05;

interface Fragment {
  /** Footprint size along x and z. */
  readonly sizeX: number;
  readonly sizeZ: number;
  readonly height: number;
  readonly x: number;
  readonly z: number;
  readonly sink: number;
  readonly tiltX: number;
  readonly tiltZ: number;
  readonly turn: number;
  readonly color: string;
  /** Direction and spin when it falls. */
  readonly drift: readonly [number, number];
  readonly spin: readonly [number, number, number];
}

interface Rect {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

/**
 * A cracked slab: the tile is split by one crack, and one half split again by a second crack,
 * giving three uneven fragments over a dark base that shows through the cracks.
 */
function fragmentsFor(cell: Cell, palette: ScenePalette): Fragment[] {
  const r = (salt: number) => cellRandom(cell.x, cell.z, salt);
  const light = new Color(palette.crumble);
  const dark = new Color(palette.crumbleDark);
  const alongX = r(1) < 0.5;
  const cut1 = (r(2) - 0.5) * 0.3;
  const cut2 = (r(3) - 0.5) * 0.4;
  const g = CRACK / 2;
  const whole: Rect = { x0: -HALF, x1: HALF, z0: -HALF, z1: HALF };
  // First crack across the tile, second crack splits the larger-looking half.
  const [a, b]: [Rect, Rect] = alongX
    ? [{ ...whole, x1: cut1 - g }, { ...whole, x0: cut1 + g }]
    : [{ ...whole, z1: cut1 - g }, { ...whole, z0: cut1 + g }];
  const [b1, b2]: [Rect, Rect] = alongX
    ? [{ ...b, z1: cut2 - g }, { ...b, z0: cut2 + g }]
    : [{ ...b, x1: cut2 - g }, { ...b, x0: cut2 + g }];
  return [a, b1, b2].map((rect, i) => {
    const q = (salt: number) => r(10 + i * 10 + salt);
    const x = (rect.x0 + rect.x1) / 2;
    const z = (rect.z0 + rect.z1) / 2;
    return {
      sizeX: rect.x1 - rect.x0,
      sizeZ: rect.z1 - rect.z0,
      height: 0.26 + q(1) * 0.04,
      x,
      z,
      sink: q(2) * 0.04,
      tiltX: (q(3) - 0.5) * 0.08,
      tiltZ: (q(4) - 0.5) * 0.08,
      turn: (q(5) - 0.5) * 0.06,
      color: `#${light.clone().lerp(dark, 0.15 + q(6) * 0.45).getHexString()}`,
      drift: [x * 2 + (q(7) - 0.5) * 0.4, z * 2 + (q(8) - 0.5) * 0.4],
      spin: [(q(9) - 0.5) * 5, (q(0) - 0.5) * 5, (q(1) - 0.5) * 5],
    };
  });
}

function CrumbleTile({ cell, level, broken }: { cell: Cell; level: Level; broken: boolean }) {
  const { palette } = useBiomeTheme();
  const ice = useSignature('crumble');
  const group = useRef<Group>(null);
  const pieces = useRef<(Mesh | null)[]>([]);
  const base = useRef<Mesh>(null);
  const fragments = useMemo(() => fragmentsFor(cell, palette), [cell, palette]);
  // Already broken when the scene mounts: start in the final state, no fall animation.
  const fallingFor = useRef(broken ? FALL_SECONDS : 0);

  useFrame(({ clock }, delta) => {
    const node = group.current;
    if (!node) return;
    const now = clock.getElapsedTime();

    if (!broken) {
      fallingFor.current = 0;
      node.visible = true;
      // Pop in with the level intro, or again after a restart brought the tile back.
      node.scale.setScalar(
        timeline.resetAt > timeline.introAt
          ? popScale(now - timeline.resetAt, RESTORE_SECONDS)
          : popScale(now - timeline.introAt - introDelay(cell, level)),
      );
      base.current?.position.set(0, BASE_Y, 0);
      fragments.forEach((f, i) => {
        const piece = pieces.current[i];
        if (!piece) return;
        piece.position.set(f.x, -f.height / 2 - f.sink, f.z);
        piece.rotation.set(f.tiltX, f.turn, f.tiltZ);
      });
      return;
    }

    if (fallingFor.current >= FALL_SECONDS) {
      node.visible = false;
      return;
    }
    fallingFor.current += Math.min(delta, 1 / 20);
    const t = fallingFor.current;
    base.current?.position.set(0, BASE_Y - 5 * t * t, 0);
    fragments.forEach((f, i) => {
      const piece = pieces.current[i];
      if (!piece) return;
      const lag = i * 0.04; // fragments break off one after another
      const ft = Math.max(0, t - lag);
      piece.position.set(f.x + f.drift[0] * ft * 0.6, -f.height / 2 - f.sink - 6 * ft * ft, f.z + f.drift[1] * ft * 0.6);
      piece.rotation.set(f.tiltX + f.spin[0] * ft, f.turn + f.spin[1] * ft, f.tiltZ + f.spin[2] * ft);
    });
  });

  return (
    <group ref={group} position={[cell.x, 0, cell.z]}>
      <mesh ref={base} position={[0, BASE_Y, 0]} receiveShadow>
        <boxGeometry args={[0.9, 0.05, 0.9]} />
        <meshStandardMaterial color={palette.crumbleBase} roughness={1} />
      </mesh>
      {fragments.map((f, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            pieces.current[i] = mesh;
          }}
          position={[f.x, -f.height / 2 - f.sink, f.z]}
          rotation={[f.tiltX, f.turn, f.tiltZ]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[f.sizeX, f.height, f.sizeZ]} />
          {ice ? (
            <meshStandardMaterial color={f.color} roughness={0.12} metalness={0.1} transparent opacity={0.86} />
          ) : (
            <meshStandardMaterial color={f.color} roughness={1} />
          )}
        </mesh>
      ))}
    </group>
  );
}

/** Crumbling tiles: a few per level, so plain meshes are fine. */
export function Crumbles({ level, state }: { level: Level; state: GameState }) {
  return (
    <>
      {level.crumbles.map((cell, i) => (
        <CrumbleTile
          key={`${level.id}:${cell.x},${cell.z}`}
          cell={cell}
          level={level}
          broken={(state.broken & (1 << i)) !== 0}
        />
      ))}
    </>
  );
}
