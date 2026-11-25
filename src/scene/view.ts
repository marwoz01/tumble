/**
 * Camera geometry shared by the camera rig and the swipe mapping. Plain math, no three,
 * so the swipe mapping stays testable and always matches what the camera shows.
 */

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

/** Direction from the look-at point towards the camera: an isometric view from the south-east. */
export const CAMERA_DIRECTION: Vec3 = { x: 1, y: 1.25, z: 1 };

const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / length, y: v.y / length, z: v.z / length };
};

/** World-space unit vectors pointing to the right of and up on the screen. */
export interface ScreenBasis {
  readonly right: Vec3;
  readonly up: Vec3;
}

export function screenBasis(cameraDirection: Vec3 = CAMERA_DIRECTION): ScreenBasis {
  const forward = normalize({ x: -cameraDirection.x, y: -cameraDirection.y, z: -cameraDirection.z });
  const right = normalize(cross(forward, { x: 0, y: 1, z: 0 }));
  const up = cross(right, forward);
  return { right, up };
}

/** Where a world-space vector points on screen, in screen coordinates (x right, y down). */
export function toScreen(v: Vec3, basis: ScreenBasis): Vec2 {
  return { x: dot(v, basis.right), y: -dot(v, basis.up) };
}
