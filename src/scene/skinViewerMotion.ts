/**
 * How the skin viewer turns the block: dragging turns it directly, letting go leaves it spinning and slowing down,
 * and after a while untouched it goes back to a slow turntable spin. Plain math (no three), so it is testable.
 */

/** Radians per point dragged. */
export const DRAG_TURN = 0.012;
/** Up/down tilt limits (radians): from a little below to well above the block. */
export const MIN_PITCH = -0.35;
export const MAX_PITCH = 0.7;
export const REST_PITCH = 0.12;
/** The turntable speed when nobody touches it (radians per second). */
export const IDLE_SPIN = 0.5;
/** Seconds after letting go before the turntable spin comes back. */
export const IDLE_AFTER = 2.5;
/** How quickly a flick slows down (per second). */
const FRICTION = 3;
/** Fastest flick (radians per second). */
const MAX_FLICK = 9;

export interface ViewerSpin {
  /** Turn around the vertical axis (radians). */
  yaw: number;
  /** Tilt towards the viewer (radians). */
  pitch: number;
  /** Turning speed left by a flick (radians per second). */
  velocity: number;
  dragging: boolean;
  /** Seconds since the block was last touched. */
  idle: number;
}

export function createSpin(): ViewerSpin {
  return { yaw: 0, pitch: REST_PITCH, velocity: 0, dragging: false, idle: IDLE_AFTER };
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** A finger moved by (dx, dy) points while dragging. */
export function dragSpin(spin: ViewerSpin, dx: number, dy: number): void {
  spin.dragging = true;
  spin.velocity = 0;
  spin.idle = 0;
  spin.yaw += dx * DRAG_TURN;
  spin.pitch = clamp(spin.pitch + dy * DRAG_TURN, MIN_PITCH, MAX_PITCH);
}

/** The finger let go with a sideways speed of `velocityX` points per second. */
export function releaseSpin(spin: ViewerSpin, velocityX: number): void {
  spin.dragging = false;
  spin.idle = 0;
  spin.velocity = clamp(velocityX * DRAG_TURN, -MAX_FLICK, MAX_FLICK);
}

/** Moves the spin on by `delta` seconds. */
export function stepSpin(spin: ViewerSpin, delta: number): void {
  if (spin.dragging) return;
  spin.idle += delta;
  spin.yaw += spin.velocity * delta;
  spin.velocity *= Math.exp(-FRICTION * delta);
  if (Math.abs(spin.velocity) < 0.05) spin.velocity = 0;
  // Back to the turntable once it has been left alone for a while.
  if (spin.velocity === 0 && spin.idle >= IDLE_AFTER) spin.yaw += IDLE_SPIN * delta;
}

/** The skin `step` places away from `id` in `ids`, wrapping around at both ends. */
export function neighbourSkin(ids: readonly string[], id: string, step: number): string {
  if (ids.length === 0) return id;
  const index = Math.max(0, ids.indexOf(id));
  return ids[(((index + step) % ids.length) + ids.length) % ids.length] ?? id;
}
