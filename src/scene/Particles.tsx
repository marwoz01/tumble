import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Euler, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three';

import { useFrame } from './r3f';

/** Upper bound on live particles: one draw call, cheap to update every frame. */
const MAX_PARTICLES = 240;

export interface BurstOptions {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly count: number;
  readonly colors: readonly string[];
  /** Horizontal speed range, units per second. */
  readonly speed: readonly [number, number];
  /** Upward speed range, units per second. */
  readonly lift: readonly [number, number];
  /** Particle edge length range. */
  readonly size: readonly [number, number];
  readonly life: number;
  readonly gravity: number;
  /** Flat confetti pieces instead of little cubes. */
  readonly flat?: boolean;
  /** Spread of the spawn point around (x, y, z). */
  readonly spread?: number;
}

interface Particle {
  alive: boolean;
  age: number;
  life: number;
  gravity: number;
  position: Vector3;
  velocity: Vector3;
  rotation: Euler;
  spin: Vector3;
  scale: Vector3;
  color: Color;
}

const pool: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({
  alive: false,
  age: 0,
  life: 1,
  gravity: 0,
  position: new Vector3(),
  velocity: new Vector3(),
  rotation: new Euler(),
  spin: new Vector3(),
  scale: new Vector3(),
  color: new Color(),
}));
let cursor = 0;
let dirtyColors = false;
/** Set by clearParticles: the next frame hides every instance, including ones that were frozen mid-air. */
let clearPending = false;

const between = (range: readonly [number, number]) => range[0] + Math.random() * (range[1] - range[0]);

/** Fire a burst. Reuses the oldest slots when the pool is full. */
export function burst(options: BurstOptions): void {
  const spread = options.spread ?? 0.15;
  for (let i = 0; i < options.count; i++) {
    const p = pool[cursor];
    cursor = (cursor + 1) % MAX_PARTICLES;
    if (!p) continue;
    const angle = Math.random() * Math.PI * 2;
    const speed = between(options.speed);
    const size = between(options.size);
    p.alive = true;
    p.age = 0;
    p.life = options.life * (0.75 + Math.random() * 0.5);
    p.gravity = options.gravity;
    p.position.set(
      options.x + (Math.random() - 0.5) * spread,
      options.y + (Math.random() - 0.5) * spread,
      options.z + (Math.random() - 0.5) * spread,
    );
    p.velocity.set(Math.cos(angle) * speed, between(options.lift), Math.sin(angle) * speed);
    p.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    p.spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    if (options.flat) p.scale.set(size * 1.6, size * 0.25, size);
    else p.scale.set(size, size, size);
    p.color.set(options.colors[Math.floor(Math.random() * options.colors.length)] ?? '#ffffff');
  }
  dirtyColors = true;
}

/** Kill every particle (level change). */
export function clearParticles(): void {
  for (const p of pool) p.alive = false;
  clearPending = true;
}

export function Particles() {
  const mesh = useRef<InstancedMesh>(null);
  const scratch = useMemo(
    () => ({ matrix: new Matrix4(), quaternion: new Quaternion(), hidden: new Vector3(0, 0, 0), scale: new Vector3() }),
    [],
  );

  useLayoutEffect(() => {
    const node = mesh.current;
    if (!node) return;
    const white = new Color('#ffffff');
    for (let i = 0; i < MAX_PARTICLES; i++) {
      node.setMatrixAt(i, scratch.matrix.makeScale(0, 0, 0));
      node.setColorAt(i, white);
    }
    node.instanceMatrix.needsUpdate = true;
    if (node.instanceColor) node.instanceColor.needsUpdate = true;
  }, [scratch]);

  useFrame((_, rawDelta) => {
    const node = mesh.current;
    if (!node) return;
    const delta = Math.min(rawDelta, 1 / 20);
    if (clearPending) {
      clearPending = false;
      for (let i = 0; i < MAX_PARTICLES; i++) node.setMatrixAt(i, scratch.matrix.makeScale(0, 0, 0));
      node.instanceMatrix.needsUpdate = true;
    }
    let any = false;
    pool.forEach((p, i) => {
      if (!p.alive) return;
      any = true;
      p.age += delta;
      if (p.age >= p.life) {
        p.alive = false;
        node.setMatrixAt(i, scratch.matrix.makeScale(0, 0, 0));
        return;
      }
      p.velocity.y -= p.gravity * delta;
      p.velocity.multiplyScalar(1 - 0.6 * delta); // air drag
      p.position.addScaledVector(p.velocity, delta);
      p.rotation.x += p.spin.x * delta;
      p.rotation.y += p.spin.y * delta;
      p.rotation.z += p.spin.z * delta;
      const fade = 1 - Math.max(0, (p.age / p.life - 0.7) / 0.3); // shrink away at the end
      scratch.quaternion.setFromEuler(p.rotation);
      scratch.scale.copy(p.scale).multiplyScalar(fade);
      node.setMatrixAt(i, scratch.matrix.compose(p.position, scratch.quaternion, scratch.scale));
      if (dirtyColors) node.setColorAt(i, p.color);
    });
    if (any || dirtyColors) {
      node.instanceMatrix.needsUpdate = true;
      if (dirtyColors && node.instanceColor) node.instanceColor.needsUpdate = true;
      dirtyColors = false;
    }
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_PARTICLES]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.6} metalness={0.1} />
    </instancedMesh>
  );
}
