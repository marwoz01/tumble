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
} from 'three';

import type { Part, Shape } from './scenery';

/**
 * The three.js pieces of a decoration (scenery.ts describes them as plain data). Shared by the game's
 * Decorations and by the biome pictures of the menus (scripts/make-biome-art.mjs), so both show the same models.
 */

/** The little floating slab each decoration stands on. */
export const SLAB_SIZE = 0.8;
export const SLAB_HEIGHT = 0.2;

export function geometryOf(shape: Shape): BufferGeometry {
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

export function materialOf(part: Part): MeshStandardMaterial {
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

/** Where a part sits within its decoration (the decoration stands on y = 0). */
export function localMatrix(part: Part): Matrix4 {
  const [sx, sy, sz] = part.scale ?? [1, 1, 1];
  const [rx, ry, rz] = part.rotation ?? [0, 0, 0];
  return new Matrix4().compose(
    new Vector3(...part.position),
    new Quaternion().setFromEuler(new Euler(rx, ry, rz)),
    new Vector3(sx, sy, sz),
  );
}
