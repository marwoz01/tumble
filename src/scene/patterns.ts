import { DataTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

import { createRandom } from '../game/random';

/** Texture size in pixels; the pattern tiles seamlessly. */
const SIZE = 128;

type Rgb = readonly [number, number, number];

const FUR: Rgb = [222, 168, 72];
const FUR_LIGHT: Rgb = [240, 200, 120];
const ROSETTE_INSIDE: Rgb = [196, 128, 44];
const SPOT: Rgb = [46, 30, 20];

/** Signed shortest offset on a wrapping (tileable) axis. */
const wrap = (d: number) => d - SIZE * Math.round(d / SIZE);

/**
 * Leopard print: warm fur with soft light patches, broken dark rosettes around a deeper
 * orange centre, and small solid spots between them. Seeded, so it looks the same every time.
 */
function paintLeopard(): Uint8Array {
  const random = createRandom(7);
  const rosettes = Array.from({ length: 16 }, () => ({
    x: random() * SIZE,
    z: random() * SIZE,
    radius: 8 + random() * 5,
    lobes: 4 + Math.floor(random() * 3),
    phase: random() * Math.PI * 2,
    squash: 0.75 + random() * 0.4,
  }));
  const spots = Array.from({ length: 22 }, () => ({ x: random() * SIZE, z: random() * SIZE, radius: 1.5 + random() * 2 }));
  const patches = Array.from({ length: 6 }, () => ({ x: random() * SIZE, z: random() * SIZE, radius: 18 + random() * 14 }));

  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let z = 0; z < SIZE; z++) {
    for (let x = 0; x < SIZE; x++) {
      let light = 0;
      for (const p of patches) {
        const d = Math.hypot(wrap(x - p.x), wrap(z - p.z)) / p.radius;
        light = Math.max(light, 1 - d);
      }
      let color: Rgb = [
        FUR[0] + (FUR_LIGHT[0] - FUR[0]) * light * 0.6,
        FUR[1] + (FUR_LIGHT[1] - FUR[1]) * light * 0.6,
        FUR[2] + (FUR_LIGHT[2] - FUR[2]) * light * 0.6,
      ];

      for (const r of rosettes) {
        const dx = wrap(x - r.x);
        const dz = wrap(z - r.z);
        const d = Math.hypot(dx, dz / r.squash);
        if (d > r.radius + 4) continue;
        const angle = Math.atan2(dz, dx);
        const wave = Math.sin(angle * r.lobes + r.phase);
        const thickness = 1.6 + 1.6 * Math.max(0, wave);
        if (wave > -0.45 && Math.abs(d - r.radius) < thickness) {
          color = SPOT; // broken dark ring
        } else if (d < r.radius - thickness * 0.5) {
          color = ROSETTE_INSIDE;
        }
      }
      for (const s of spots) {
        if (Math.hypot(wrap(x - s.x), wrap(z - s.z)) < s.radius) color = SPOT;
      }

      const i = (z * SIZE + x) * 4;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = 255;
    }
  }
  return data;
}

let leopardPixels: Uint8Array | null = null;

/**
 * A leopard-print texture repeated `repeatX` × `repeatY` times over a face.
 * The pixels are painted once and shared by every texture.
 */
export function leopardTexture(repeatX: number, repeatY: number): Texture {
  leopardPixels ??= paintLeopard();
  const texture = new DataTexture(leopardPixels, SIZE, SIZE);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.needsUpdate = true;
  return texture;
}
