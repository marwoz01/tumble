import { DataTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

import { createRandom } from '../game/random';

/**
 * Procedural, seamlessly tiling skin textures, painted once in JS (no image files, works on every platform).
 * Each pattern gives a colour map and, for glowing skins, an emissive map.
 */

/** Texture size in pixels. */
const SIZE = 128;
const TAU = Math.PI * 2;

export type PatternId = 'leopard' | 'zebra' | 'neon' | 'water' | 'marble' | 'fire' | 'galaxy' | 'glow';

type Rgb = readonly [number, number, number];

interface Painted {
  readonly color: Uint8Array;
  readonly emissive: Uint8Array | null;
}

/** Signed shortest offset on a wrapping axis. */
const wrap = (d: number) => d - SIZE * Math.round(d / SIZE);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Colour ramp through several stops, t in [0, 1]. */
function ramp(stops: readonly Rgb[], t: number): Rgb {
  const x = clamp01(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const a = stops[i] ?? stops[0] ?? [0, 0, 0];
  const b = stops[i + 1] ?? a;
  return mix(a, b, x - i);
}

/** Smooth value noise that tiles every SIZE pixels (`cells` lattice cells per tile). */
function makeNoise(seed: number, cells: number) {
  const random = createRandom(seed);
  const lattice = Array.from({ length: cells * cells }, () => random());
  const at = (i: number, j: number) => lattice[((j % cells) + cells) % cells * cells + (((i % cells) + cells) % cells)] ?? 0;
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, z: number) => {
    const fx = (x / SIZE) * cells;
    const fz = (z / SIZE) * cells;
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const u = smooth(fx - i);
    const v = smooth(fz - j);
    const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
    const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
    return top + (bottom - top) * v;
  };
}

/** Fractal noise in [0, 1]: a few octaves of tiling value noise. */
function makeFbm(seed: number, baseCells: number, octaves: number) {
  const layers = Array.from({ length: octaves }, (_, o) => makeNoise(seed + o * 101, baseCells * 2 ** o));
  return (x: number, z: number) => {
    let sum = 0;
    let weight = 0;
    layers.forEach((noise, o) => {
      const w = 0.5 ** o;
      sum += noise(x, z) * w;
      weight += w;
    });
    return sum / weight;
  };
}

function paint(colorAt: (x: number, z: number) => Rgb, emissiveAt?: (x: number, z: number) => Rgb): Painted {
  const color = new Uint8Array(SIZE * SIZE * 4);
  const emissive = emissiveAt ? new Uint8Array(SIZE * SIZE * 4) : null;
  for (let z = 0; z < SIZE; z++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (z * SIZE + x) * 4;
      const c = colorAt(x, z);
      color[i] = c[0];
      color[i + 1] = c[1];
      color[i + 2] = c[2];
      color[i + 3] = 255;
      if (emissive && emissiveAt) {
        const e = emissiveAt(x, z);
        emissive[i] = e[0];
        emissive[i + 1] = e[1];
        emissive[i + 2] = e[2];
        emissive[i + 3] = 255;
      }
    }
  }
  return { color, emissive };
}

function leopard(): Painted {
  const random = createRandom(7);
  const FUR: Rgb = [222, 168, 72];
  const FUR_LIGHT: Rgb = [240, 200, 120];
  const INSIDE: Rgb = [196, 128, 44];
  const SPOT: Rgb = [46, 30, 20];
  const rosettes = Array.from({ length: 16 }, () => ({
    x: random() * SIZE,
    z: random() * SIZE,
    radius: 8 + random() * 5,
    lobes: 4 + Math.floor(random() * 3),
    phase: random() * TAU,
    squash: 0.75 + random() * 0.4,
  }));
  const spots = Array.from({ length: 22 }, () => ({ x: random() * SIZE, z: random() * SIZE, radius: 1.5 + random() * 2 }));
  const shade = makeNoise(8, 4);
  return paint((x, z) => {
    let color = mix(FUR, FUR_LIGHT, shade(x, z) * 0.7);
    for (const r of rosettes) {
      const dx = wrap(x - r.x);
      const dz = wrap(z - r.z);
      const d = Math.hypot(dx, dz / r.squash);
      if (d > r.radius + 4) continue;
      const wave = Math.sin(Math.atan2(dz, dx) * r.lobes + r.phase);
      const thickness = 1.6 + 1.6 * Math.max(0, wave);
      if (wave > -0.45 && Math.abs(d - r.radius) < thickness) color = SPOT;
      else if (d < r.radius - thickness * 0.5) color = INSIDE;
    }
    for (const s of spots) if (Math.hypot(wrap(x - s.x), wrap(z - s.z)) < s.radius) color = SPOT;
    return color;
  });
}

function zebra(): Painted {
  const bend = makeFbm(21, 4, 3);
  return paint((x, z) => {
    // Stripes run across the face, bent by noise, with tapering ends where the noise pinches them.
    const phase = (z / SIZE) * 7 + (bend(x, z) - 0.5) * 2.4 + Math.sin((x / SIZE) * TAU) * 0.3;
    const stripe = Math.sin(phase * TAU);
    const width = 0.15 + bend(x + 40, z) * 0.35;
    // Soft edge over a couple of pixels instead of a hard step, so stripes do not look jagged.
    const ink = clamp01((stripe - (1 - width * 2)) * 6 + 0.5);
    return mix([246, 243, 236], [24, 22, 24], ink);
  });
}

function neon(): Painted {
  // Dark glass panel with a bright tube along its edges and a thin inner frame.
  const glow = (x: number, z: number) => {
    const edge = Math.min(x, z, SIZE - 1 - x, SIZE - 1 - z);
    const outer = Math.exp(-((edge - 6) ** 2) / 6);
    const inner = Math.exp(-((edge - 20) ** 2) / 1.5) * 0.55;
    return clamp01(outer + inner);
  };
  const TUBE: Rgb = [70, 255, 240];
  const BODY: Rgb = [12, 14, 30];
  return paint(
    (x, z) => mix(BODY, [180, 255, 250], glow(x, z)),
    (x, z) => mix([0, 0, 0], TUBE, glow(x, z)),
  );
}

function water(): Painted {
  const swirl = makeFbm(31, 4, 3);
  return paint((x, z) => {
    // Caustics: bright where several tiling waves line up.
    const a = Math.sin(((x + swirl(x, z) * 30) / SIZE) * TAU * 3);
    const b = Math.sin(((z + swirl(z, x) * 30) / SIZE) * TAU * 3);
    const c = Math.sin(((x + z) / SIZE) * TAU * 2 + swirl(x, z) * 4);
    const caustic = clamp01(1 - Math.abs(a + b + c) * 0.55) ** 3;
    const deep = swirl(x * 2, z * 2);
    return mix(mix([20, 90, 170], [40, 150, 215], deep), [215, 245, 255], caustic);
  });
}

function marble(): Painted {
  const turbulence = makeFbm(41, 3, 4);
  return paint((x, z) => {
    const vein = Math.abs(Math.sin(((x + z * 0.6) / SIZE) * TAU * 2 + turbulence(x, z) * 9));
    const fine = Math.abs(Math.sin(((x * 0.4 - z) / SIZE) * TAU * 3 + turbulence(z, x) * 7));
    const dark = clamp01(1 - vein * 6) * 0.75 + clamp01(1 - fine * 10) * 0.35;
    return mix([244, 241, 236], [92, 96, 110], clamp01(dark));
  });
}

const FIRE: readonly Rgb[] = [
  [40, 4, 2],
  [150, 20, 6],
  [235, 80, 10],
  [255, 170, 30],
  [255, 240, 150],
];

function fire(): Painted {
  const flames = makeFbm(51, 4, 4);
  const heat = (x: number, z: number) => {
    // Tongues of flame: noise stretched along the face, hotter towards one end of the tile.
    const n = flames(x, z);
    const lift = 0.5 + 0.5 * Math.sin((z / SIZE) * TAU);
    return clamp01(n * 1.5 - 0.35 + lift * 0.25);
  };
  return paint(
    (x, z) => ramp(FIRE, heat(x, z)),
    (x, z) => ramp(FIRE, heat(x, z) * 1.1),
  );
}

function galaxy(): Painted {
  const random = createRandom(61);
  const nebula = makeFbm(62, 3, 4);
  const stars = Array.from({ length: 70 }, () => ({ x: random() * SIZE, z: random() * SIZE, size: 0.6 + random() * 1.2 }));
  const starLight = (x: number, z: number) => {
    let light = 0;
    for (const s of stars) {
      const d = Math.hypot(wrap(x - s.x), wrap(z - s.z));
      if (d < 3) light = Math.max(light, clamp01(1 - d / s.size));
    }
    return light;
  };
  return paint(
    (x, z) => {
      const n = nebula(x, z);
      const sky = ramp([[8, 6, 26], [40, 20, 90], [130, 50, 160], [60, 140, 220]], n * 1.2 - 0.1);
      return mix(sky, [255, 255, 255], starLight(x, z));
    },
    (x, z) => {
      const n = clamp01(nebula(x, z) * 1.4 - 0.55);
      return mix(mix([0, 0, 0], [90, 40, 140], n), [255, 255, 255], starLight(x, z));
    },
  );
}

function glow(): Painted {
  // Radioactive crystal: glowing cells with dark seams between them.
  const random = createRandom(71);
  const seeds = Array.from({ length: 18 }, () => ({ x: random() * SIZE, z: random() * SIZE }));
  const cell = (x: number, z: number) => {
    let first = Infinity;
    let second = Infinity;
    for (const s of seeds) {
      const d = Math.hypot(wrap(x - s.x), wrap(z - s.z));
      if (d < first) {
        second = first;
        first = d;
      } else if (d < second) second = d;
    }
    return { seam: clamp01((second - first) / 6), centre: clamp01(1 - first / 22) };
  };
  return paint(
    (x, z) => {
      const { seam, centre } = cell(x, z);
      return mix([20, 50, 20], mix([110, 230, 60], [230, 255, 170], centre), seam);
    },
    (x, z) => {
      const { seam, centre } = cell(x, z);
      return mix([0, 0, 0], mix([60, 200, 30], [200, 255, 120], centre), seam);
    },
  );
}

const PAINTERS: Readonly<Record<PatternId, () => Painted>> = { leopard, zebra, neon, water, marble, fire, galaxy, glow };
const painted = new Map<PatternId, Painted>();

function texture(pixels: Uint8Array, repeatX: number, repeatY: number, srgb: boolean): Texture {
  const result = new DataTexture(pixels, SIZE, SIZE);
  if (srgb) result.colorSpace = SRGBColorSpace;
  result.wrapS = RepeatWrapping;
  result.wrapT = RepeatWrapping;
  result.repeat.set(repeatX, repeatY);
  result.needsUpdate = true;
  return result;
}

export interface PatternTextures {
  readonly map: Texture;
  readonly emissiveMap: Texture | null;
}

/** Textures for one face, the pattern repeated `repeatX` × `repeatY` times. Pixels are painted once and shared. */
export function patternTextures(pattern: PatternId, repeatX: number, repeatY: number): PatternTextures {
  let pixels = painted.get(pattern);
  if (!pixels) {
    pixels = PAINTERS[pattern]();
    painted.set(pattern, pixels);
  }
  return {
    map: texture(pixels.color, repeatX, repeatY, true),
    emissiveMap: pixels.emissive ? texture(pixels.emissive, repeatX, repeatY, true) : null,
  };
}
