import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, MeshBasicMaterial, Object3D, SphereGeometry, type InstancedMesh } from 'three';

import { createRandom } from '../game/random';
import { useBiomeTheme } from './BiomeTheme';
import { useFrame } from './r3f';
import { SCENERY } from './scenery';

/** The space the weather drifts through (and wraps around in). */
export interface WeatherBox {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly z0: number;
  readonly z1: number;
}

const wrap = (value: number, from: number, to: number) => {
  const span = to - from;
  return from + ((((value - from) % span) + span) % span);
};

/**
 * The biome's weather: snow, sand, leaves, bubbles, embers, stars… One instanced mesh; every speck's place is a
 * pure function of time (its start, drift and sway), so nothing is stored per frame.
 */
export function Weather({ box }: { box: WeatherBox }) {
  const { id } = useBiomeTheme();
  const spec = SCENERY[id].weather;
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const specks = useMemo(() => {
    const random = createRandom(spec.count * 7919 + id.length);
    return Array.from({ length: spec.count }, () => ({
      x: random(),
      y: random(),
      z: random(),
      phase: random() * Math.PI * 2,
      speed: 0.7 + random() * 0.6,
    }));
  }, [spec.count, id]);
  const geometry = useMemo(() => (spec.flat ? new BoxGeometry(1, 0.15, 0.6) : new SphereGeometry(1, 6, 4)), [spec.flat]);
  const material = useMemo(
    () => new MeshBasicMaterial({ color: spec.color, transparent: true, opacity: spec.opacity, depthWrite: false }),
    [spec.color, spec.opacity],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }) => {
    const instanced = mesh.current;
    if (!instanced) return;
    const t = clock.getElapsedTime();
    const [vx, vy, vz] = spec.velocity;
    specks.forEach((s, i) => {
      const sway = Math.sin(t * 1.3 + s.phase) * spec.sway;
      dummy.position.set(
        wrap(box.x0 + s.x * (box.x1 - box.x0) + vx * s.speed * t + sway, box.x0, box.x1),
        wrap(box.y0 + s.y * (box.y1 - box.y0) + vy * s.speed * t, box.y0, box.y1),
        wrap(box.z0 + s.z * (box.z1 - box.z0) + vz * s.speed * t - sway * 0.5, box.z0, box.z1),
      );
      const pulse = spec.twinkle ? 0.45 + 0.55 * Math.abs(Math.sin(t * 2.2 + s.phase)) : 1;
      dummy.scale.setScalar(spec.size * pulse);
      if (spec.flat) dummy.rotation.set(t * 1.7 + s.phase, t * 1.1 + s.phase, 0);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, spec.count]} frustumCulled={false} />;
}
