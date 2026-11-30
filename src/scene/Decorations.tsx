import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Euler,
  Matrix4,
  MeshStandardMaterial,
  OctahedronGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from 'three';

import type { Level } from '../game/types';
import { useBiomeTheme } from './BiomeTheme';
import { layoutDecorations, type Footprint, type Placement } from './decorationLayout';
import { introDuration, popScale } from './motion';
import { useFrame } from './r3f';
import { SCENERY, type DecorationKind, type Part, type Shape } from './scenery';
import { timeline } from './timeline';

/** The little floating slab under each decoration, a bit below the board's tiles. */
const SLAB_SIZE = 0.8;
const SLAB_HEIGHT = 0.2;
const GROUND = -0.38;
/** Longer than any pop-in, so a settled decoration is surely at full size. */
const POP_SECONDS = 1;

function geometryOf(shape: Shape): BufferGeometry {
  switch (shape.kind) {
    case 'box':
      return new BoxGeometry(...shape.size);
    case 'cylinder':
      return new CylinderGeometry(shape.top, shape.bottom, shape.height, shape.segments ?? 8);
    case 'cone':
      return new ConeGeometry(shape.radius, shape.height, shape.segments ?? 8);
    case 'sphere':
      return new SphereGeometry(shape.radius, 10, 8);
    case 'octahedron':
      return new OctahedronGeometry(shape.radius);
    case 'dodecahedron':
      return new DodecahedronGeometry(shape.radius);
    case 'torus':
      return new TorusGeometry(shape.radius, shape.tube, 6, 24);
  }
}

function materialOf(part: Part): MeshStandardMaterial {
  const color = new Color(part.color);
  return new MeshStandardMaterial({
    color,
    emissive: part.glow ? color : new Color('#000000'),
    emissiveIntensity: part.glow ?? 0,
    roughness: 0.8,
    flatShading: true,
    transparent: part.opacity !== undefined,
    opacity: part.opacity ?? 1,
  });
}

function localMatrix(part: Part): Matrix4 {
  const [sx, sy, sz] = part.scale ?? [1, 1, 1];
  const [rx, ry, rz] = part.rotation ?? [0, 0, 0];
  return new Matrix4().compose(
    new Vector3(...part.position),
    new Quaternion().setFromEuler(new Euler(rx, ry, rz)),
    new Vector3(sx, sy, sz),
  );
}

interface Group {
  readonly key: string;
  readonly kind: DecorationKind;
  readonly placements: readonly Placement[];
}

const scratch = { base: new Matrix4(), q: new Quaternion(), axis: new Vector3(0, 1, 0), v: new Vector3(), s: new Vector3() };
/** The slab hangs below the decoration's feet. */
const SLAB_OFFSET = new Matrix4().makeTranslation(0, -SLAB_HEIGHT / 2, 0);

/** The matrix of a decoration's root: on its slab, turned, scaled (times its pop-in). */
function rootMatrix(p: Placement, pop: number, out: Matrix4): Matrix4 {
  scratch.q.setFromAxisAngle(scratch.axis, p.turn);
  scratch.s.setScalar(Math.max(0.0001, p.scale * pop));
  return out.compose(scratch.v.set(p.x, GROUND, p.z), scratch.q, scratch.s);
}

/** Seconds after the board's intro starts that a decoration pops in (after the tiles, outwards). */
function delayOf(p: Placement, level: Level | undefined): number {
  if (!level) return 0;
  const cx = (level.width - 1) / 2;
  const cz = (level.depth - 1) / 2;
  return introDuration(level) * 0.5 + Math.hypot(p.x - cx, p.z - cz) * 0.04;
}

/**
 * The biome's decorations around a board, each on its own floating slab. One instanced mesh per shape,
 * so a whole biome costs a handful of draw calls. They pop in after the board when `level` is given.
 */
export function Decorations({ footprint, level }: { footprint: Footprint; level?: Level }) {
  const { id, palette } = useBiomeTheme();
  const scenery = SCENERY[id];
  const placements = useMemo(
    () => layoutDecorations(footprint, { tall: scenery.tall.length, small: scenery.small.length }),
    [footprint, scenery],
  );
  const groups = useMemo<Group[]>(() => {
    const byKey = new Map<string, Group>();
    for (const p of placements) {
      const kind = (p.tall ? scenery.tall : scenery.small)[p.variant];
      if (!kind) continue;
      const key = `${p.tall ? 't' : 's'}${p.variant}`;
      const group = byKey.get(key);
      byKey.set(key, { key, kind, placements: [...(group?.placements ?? []), p] });
    }
    return [...byKey.values()];
  }, [placements, scenery]);

  const slabGeometry = useMemo(() => new BoxGeometry(SLAB_SIZE, SLAB_HEIGHT, SLAB_SIZE), []);
  const slabMaterial = useMemo(() => new MeshStandardMaterial({ color: palette.tileDark, roughness: 0.9 }), [palette.tileDark]);
  const parts = useMemo(
    () =>
      groups.map((group) =>
        group.kind.parts.map((part) => ({ geometry: geometryOf(part.shape), material: materialOf(part), local: localMatrix(part) })),
      ),
    [groups],
  );
  useEffect(
    () => () => {
      for (const list of parts) {
        for (const { geometry, material } of list) {
          geometry.dispose();
          material.dispose();
        }
      }
    },
    [parts],
  );
  useEffect(() => () => slabGeometry.dispose(), [slabGeometry]);
  useEffect(() => () => slabMaterial.dispose(), [slabMaterial]);

  return (
    <group>
      <Instances
        geometry={slabGeometry}
        material={slabMaterial}
        placements={placements}
        local={SLAB_OFFSET}
        level={level}
        shadow="receive"
      />
      {groups.map((group, g) =>
        (parts[g] ?? []).map(({ geometry, material, local }, k) => (
          <Instances
            key={`${group.key}-${k}`}
            geometry={geometry}
            material={material}
            placements={group.placements}
            local={local}
            level={level}
            shadow="cast"
          />
        )),
      )}
    </group>
  );
}

/** One shape of one kind of decoration, for every place it stands; pops in with the board when `level` is given. */
function Instances({
  geometry,
  material,
  placements,
  local,
  level,
  shadow,
}: {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
  placements: readonly Placement[];
  local: Matrix4;
  level: Level | undefined;
  shadow: 'cast' | 'receive';
}) {
  const mesh = useRef<InstancedMesh>(null);
  const settled = useRef(false);

  /**
   * Puts every instance in place for time `now` (null: hidden, waiting for the board's intro);
   * true once all of them have fully popped in.
   */
  const place = (instanced: InstancedMesh, now: number | null): boolean => {
    let done = now !== null;
    placements.forEach((p, i) => {
      // introAt may still be -Infinity before the Director's first frame: then the intro is long over.
      const t = !level ? Infinity : now === null ? -1 : Math.max(-1, now - timeline.introAt - delayOf(p, level));
      const pop = level ? popScale(t) : 1;
      // Not settled while popping (popScale overshoots above 1 on the way).
      if (t < POP_SECONDS) done = false;
      rootMatrix(p, pop, scratch.base).multiply(local);
      instanced.setMatrixAt(i, scratch.base);
    });
    instanced.instanceMatrix.needsUpdate = true;
    return done;
  };

  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    // Hidden until the first frame places it (when popping in with the board).
    settled.current = place(instanced, level ? null : 0);
  });

  useFrame(({ clock }) => {
    const instanced = mesh.current;
    if (!instanced || settled.current) return;
    settled.current = place(instanced, clock.getElapsedTime());
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, Math.max(1, placements.length)]}
      count={placements.length}
      castShadow={shadow === 'cast'}
      receiveShadow={shadow === 'receive'}
    />
  );
}
