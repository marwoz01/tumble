import { useLayoutEffect } from 'react';

import type { Level } from '../game/types';
import { sc } from '../ui/scale';
import { useThree } from './r3f';
import { CAMERA_DIRECTION, screenBasis, type Vec3 } from './view';

/** Screen space (in points) reserved by overlays, so the board is fitted into what is left. */
export interface ViewInsets {
  readonly top: number;
  readonly bottom: number;
}

const DISTANCE = 30;
// Grow with the interface on tablets, so the board fills the bigger screen too.
const MARGIN = sc(24);
const MAX_ZOOM = sc(90);

/** Isometric orthographic camera, zoomed and centred so the whole board fits the free area. */
export function CameraRig({ level, insets }: { level: Level; insets: ViewInsets }) {
  // Read the camera inside the effect: it is a three object we configure, not React state.
  const getState = useThree((s) => s.get);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);

  useLayoutEffect(() => {
    const { camera } = getState();
    const basis = screenBasis();
    const cx = (level.width - 1) / 2;
    const cz = (level.depth - 1) / 2;

    // Screen extent of the board box (tiles plus a standing block's height).
    let minR = Infinity;
    let maxR = -Infinity;
    let minU = Infinity;
    let maxU = -Infinity;
    for (const x of [-0.5, level.width - 0.5]) {
      for (const z of [-0.5, level.depth - 0.5]) {
        for (const y of [-0.3, 2]) {
          const v: Vec3 = { x: x - cx, y, z: z - cz };
          const r = v.x * basis.right.x + v.y * basis.right.y + v.z * basis.right.z;
          const u = v.x * basis.up.x + v.y * basis.up.y + v.z * basis.up.z;
          minR = Math.min(minR, r);
          maxR = Math.max(maxR, r);
          minU = Math.min(minU, u);
          maxU = Math.max(maxU, u);
        }
      }
    }

    const freeWidth = Math.max(1, width - MARGIN * 2);
    const freeHeight = Math.max(1, height - insets.top - insets.bottom - MARGIN * 2);
    const zoom = Math.min(MAX_ZOOM, freeWidth / (maxR - minR), freeHeight / (maxU - minU));

    // Centre the board's screen box inside the free area (between the overlays).
    const shiftUp = (insets.top - insets.bottom) / 2 / zoom;
    const midR = (minR + maxR) / 2;
    const midU = (minU + maxU) / 2 + shiftUp;
    const target = {
      x: cx + basis.right.x * midR + basis.up.x * midU,
      y: basis.right.y * midR + basis.up.y * midU,
      z: cz + basis.right.z * midR + basis.up.z * midU,
    };

    camera.position.set(
      target.x + CAMERA_DIRECTION.x * DISTANCE,
      target.y + CAMERA_DIRECTION.y * DISTANCE,
      target.z + CAMERA_DIRECTION.z * DISTANCE,
    );
    camera.up.set(0, 1, 0);
    camera.lookAt(target.x, target.y, target.z);
    camera.zoom = zoom;
    camera.near = 0.1;
    camera.far = DISTANCE * 4;
    camera.updateProjectionMatrix();
  }, [getState, width, height, level, insets.top, insets.bottom]);

  return null;
}
