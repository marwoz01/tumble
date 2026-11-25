import { Quaternion, Vector3 } from 'three';

import { occupiedCells } from '../game/block';
import type { BlockState, Direction } from '../game/types';

/**
 * Where the 1×2×1 block mesh sits for a logical block state, and how it moves during a roll.
 * World layout: cell (x, z) is centred on (x, 0, z); tile tops are at y = 0.
 * The block geometry is a box of size (1, 2, 1) centred on its origin.
 */
export interface Pose {
  readonly position: Vector3;
  readonly quaternion: Quaternion;
}

export function createPose(): Pose {
  return { position: new Vector3(), quaternion: new Quaternion() };
}

const X_AXIS = new Vector3(1, 0, 0);
const Z_AXIS = new Vector3(0, 0, 1);
const QUARTER_TURN = Math.PI / 2;

export function restPose(block: BlockState, out: Pose = createPose()): Pose {
  switch (block.orientation) {
    case 'standing':
      out.position.set(block.x, 1, block.z);
      out.quaternion.identity();
      break;
    case 'lyingX':
      out.position.set(block.x + 0.5, 0.5, block.z);
      out.quaternion.setFromAxisAngle(Z_AXIS, QUARTER_TURN);
      break;
    case 'lyingZ':
      out.position.set(block.x, 0.5, block.z + 0.5);
      out.quaternion.setFromAxisAngle(X_AXIS, QUARTER_TURN);
      break;
  }
  return out;
}

/** A roll is a quarter turn around the bottom edge on the side the block moves to. */
export interface RollMotion {
  readonly pivot: Vector3;
  readonly axis: Vector3;
  readonly angle: number;
}

export function rollMotion(from: BlockState, direction: Direction): RollMotion {
  const cells = occupiedCells(from);
  const xs = cells.map((c) => c.x);
  const zs = cells.map((c) => c.z);
  const minX = Math.min(...xs) - 0.5;
  const maxX = Math.max(...xs) + 0.5;
  const minZ = Math.min(...zs) - 0.5;
  const maxZ = Math.max(...zs) + 0.5;
  const midX = (minX + maxX) / 2;
  const midZ = (minZ + maxZ) / 2;
  switch (direction) {
    case 'east':
      return { pivot: new Vector3(maxX, 0, midZ), axis: Z_AXIS, angle: -QUARTER_TURN };
    case 'west':
      return { pivot: new Vector3(minX, 0, midZ), axis: Z_AXIS, angle: QUARTER_TURN };
    case 'south':
      return { pivot: new Vector3(midX, 0, maxZ), axis: X_AXIS, angle: QUARTER_TURN };
    case 'north':
      return { pivot: new Vector3(midX, 0, minZ), axis: X_AXIS, angle: -QUARTER_TURN };
  }
}

const turn = new Quaternion();
const offset = new Vector3();

/** Pose after turning `start` by `fraction` of the roll (0 = start, 1 = landed). */
export function rollPose(start: Pose, motion: RollMotion, fraction: number, out: Pose): Pose {
  turn.setFromAxisAngle(motion.axis, motion.angle * fraction);
  offset.copy(start.position).sub(motion.pivot).applyQuaternion(turn);
  out.position.copy(motion.pivot).add(offset);
  out.quaternion.copy(turn).multiply(start.quaternion);
  return out;
}

/** Smooth start and finish, like a heavy block tipping over. */
export function easeRoll(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}
