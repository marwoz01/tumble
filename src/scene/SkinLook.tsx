import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Box3, Color, type Mesh, type MeshStandardMaterial, type PointLight } from 'three';

import { burst, type BurstOptions } from './Particles';
import { patternTextures, type PatternTextures } from './patterns';
import { useFrame } from './r3f';
import type { Skin, SkinParticles } from './skins';

/** Box faces in three.js order: +x, -x, +y, -y, +z, -z. The block is 1 × 2 × 1, so ±y are the square ends. */
const FACE_IS_END = [false, false, true, true, false, false] as const;

/** Seconds between emissions, and the burst each one fires (position filled in per emission). */
const EMITTERS: Readonly<Record<SkinParticles, { every: number; burst: Omit<BurstOptions, 'x' | 'y' | 'z'> }>> = {
  embers: {
    every: 0.07,
    burst: { count: 1, colors: ['#ffb02e', '#ff6a1a', '#ffe08a'], speed: [0.1, 0.5], lift: [0.8, 1.8], size: [0.03, 0.06], life: 0.8, gravity: -1.5 },
  },
  bubbles: {
    every: 0.22,
    burst: { count: 1, colors: ['#d7f5ff', '#9fdcff'], speed: [0.05, 0.2], lift: [0.4, 0.8], size: [0.04, 0.08], life: 1.2, gravity: -0.5 },
  },
  sparkles: {
    every: 0.12,
    burst: { count: 1, colors: ['#ffffff', '#ffd6f5', '#fff3a8', '#bfe3ff'], speed: [0.2, 0.6], lift: [0.2, 0.7], size: [0.03, 0.06], life: 0.6, gravity: 0 },
  },
  glints: {
    every: 0.45,
    burst: { count: 1, colors: ['#ffffff', '#fff6d0'], speed: [0, 0.1], lift: [0.05, 0.2], size: [0.04, 0.07], life: 0.4, gravity: 0 },
  },
};

interface FaceTextures {
  readonly side: PatternTextures;
  readonly end: PatternTextures;
}

function texturesFor(skin: Skin): FaceTextures | null {
  if (!skin.pattern) return null;
  const s = skin.scale ?? 0.5;
  return { side: patternTextures(skin.pattern, s, s * 2), end: patternTextures(skin.pattern, s, s) };
}

function disposeAll(textures: FaceTextures | null): void {
  if (!textures) return;
  for (const face of [textures.side, textures.end]) {
    face.map.dispose();
    face.emissiveMap?.dispose();
  }
}

/**
 * The block's look for a skin: materials (attached to the parent mesh), an optional travelling light,
 * and per-frame effects (glow pulse, flowing pattern, rainbow colour, particles).
 * Render it as the only child of the block mesh, keyed by skin id.
 */
export function SkinLook({ skin, mesh }: { skin: Skin; mesh: RefObject<Mesh | null> }) {
  const textures = useMemo(() => texturesFor(skin), [skin]);
  useEffect(() => () => disposeAll(textures), [textures]);
  const materials = useRef<(MeshStandardMaterial | null)[]>([]);
  const light = useRef<PointLight>(null);
  const emitIn = useRef(0);
  const scratch = useMemo(() => ({ box: new Box3(), color: new Color() }), []);
  const baseIntensity = skin.emissiveIntensity ?? 0;

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 20);
    const t = clock.getElapsedTime();
    const pulse = skin.pulse ? 0.75 + 0.25 * Math.sin(t * skin.pulse) : 1;

    if (textures && skin.flow) {
      for (const face of [textures.side, textures.end]) {
        for (const texture of [face.map, face.emissiveMap]) {
          if (!texture) continue;
          texture.offset.x = (texture.offset.x + skin.flow[0] * delta) % 1;
          texture.offset.y = (texture.offset.y + skin.flow[1] * delta) % 1;
        }
      }
    }
    if (skin.rainbow) scratch.color.setHSL((t * 0.12) % 1, 0.8, 0.58);
    for (const material of materials.current) {
      if (!material) continue;
      if (baseIntensity > 0) material.emissiveIntensity = baseIntensity * pulse;
      if (skin.rainbow) {
        material.color.copy(scratch.color);
        material.emissive.copy(scratch.color);
      }
    }
    if (light.current) {
      const flicker = skin.particles === 'embers' ? 0.85 + Math.random() * 0.3 : pulse;
      light.current.intensity = 4 * flicker;
    }

    const node = mesh.current;
    const emitter = skin.particles ? EMITTERS[skin.particles] : null;
    if (!node || !emitter || !node.visible) return;
    emitIn.current -= delta;
    if (emitIn.current > 0) return;
    emitIn.current = emitter.every;
    // Anywhere on the block, wherever it is and however it lies.
    const { min, max } = scratch.box.setFromObject(node);
    const fromTop = skin.particles === 'embers' || skin.particles === 'bubbles';
    burst({
      ...emitter.burst,
      x: min.x + Math.random() * (max.x - min.x),
      y: fromTop ? max.y - Math.random() * 0.3 : min.y + Math.random() * (max.y - min.y),
      z: min.z + Math.random() * (max.z - min.z),
      spread: 0.05,
    });
  });

  const common = {
    roughness: skin.roughness,
    metalness: skin.metalness,
    transparent: (skin.opacity ?? 1) < 1,
    opacity: skin.opacity ?? 1,
  };
  return (
    <>
      {textures ? (
        FACE_IS_END.map((isEnd, i) => {
          const face = isEnd ? textures.end : textures.side;
          return (
            <meshStandardMaterial
              key={i}
              attach={`material-${i}`}
              ref={(material) => {
                materials.current[i] = material;
              }}
              {...common}
              color="#ffffff"
              map={face.map}
              emissiveMap={face.emissiveMap}
              emissive={skin.emissive ?? '#000000'}
              emissiveIntensity={baseIntensity}
            />
          );
        })
      ) : (
        <meshStandardMaterial
          ref={(material) => {
            materials.current[0] = material;
          }}
          {...common}
          color={skin.color}
          emissive={skin.rainbow ? skin.color : (skin.emissive ?? '#000000')}
          emissiveIntensity={baseIntensity}
        />
      )}
      {skin.light && <pointLight ref={light} color={skin.light} intensity={4} distance={4} decay={2} />}
    </>
  );
}
