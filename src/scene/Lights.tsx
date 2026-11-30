import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, type DirectionalLight } from 'three';

import type { Level } from '../game/types';
import { useBiomeTheme } from './BiomeTheme';

const SHADOW_MAP_SIZE = 1024;

/** Soft sky light plus one sun casting a shadow sized to the board. */
export function Lights({ level }: { level: Level }) {
  const { palette } = useBiomeTheme();
  const sun = useRef<DirectionalLight>(null);
  const target = useMemo(() => new Object3D(), []);
  const cx = (level.width - 1) / 2;
  const cz = (level.depth - 1) / 2;
  const reach = Math.max(level.width, level.depth) / 2 + 3;

  useLayoutEffect(() => {
    const light = sun.current;
    if (!light) return;
    target.position.set(cx, 0, cz);
    target.updateMatrixWorld();
    light.target = target;
    const cam = light.shadow.camera;
    cam.left = -reach;
    cam.right = reach;
    cam.top = reach;
    cam.bottom = -reach;
    cam.near = 0.5;
    cam.far = 40;
    cam.updateProjectionMatrix();
    light.shadow.needsUpdate = true;
  }, [cx, cz, reach, target]);

  return (
    <>
      <hemisphereLight args={[palette.skyLight, palette.groundLight, 1.6]} />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        position={[cx - 4, 12, cz + 6]}
        intensity={2.2}
        color={palette.sun}
        castShadow
        shadow-mapSize={[SHADOW_MAP_SIZE, SHADOW_MAP_SIZE]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-radius={4}
      />
    </>
  );
}
