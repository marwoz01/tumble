import { DataTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

import { createRandom } from '../game/random';

/**
 * Procedural, seamlessly tiling skin textures, painted once in JS (no image files, works on every platform).
 * Each pattern gives a colour map and, for glowing skins, an emissive map.
 */

/** Texture size in pixels. */
const SIZE = 128;
const TAU = Math.PI * 2;

export type PatternId =
  | 'leopard' | 'zebra' | 'neon' | 'water' | 'marble' | 'fire' | 'galaxy' | 'glow'
  // biome skins
  | 'flowers' | 'frost' | 'sandstone' | 'leaves' | 'lagoon' | 'magma' | 'aurora';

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

// ----- biome skins: earned by finishing every level of a biome -----

/** Distances to the nearest and second-nearest of `points` (tiling), for cell patterns (frost, magma). */
function cellular(points: readonly { x: number; z: number }[], x: number, z: number): [number, number] {
  let first = Infinity;
  let second = Infinity;
  for (const p of points) {
    const d = Math.hypot(wrap(x - p.x), wrap(z - p.z));
    if (d < first) {
      second = first;
      first = d;
    } else if (d < second) second = d;
  }
  return [first, second];
}

/** Meadow: grass dotted with little flowers. */
function flowers(): Painted {
  const random = createRandom(31);
  const GRASS: readonly Rgb[] = [[86, 140, 52], [112, 168, 66], [140, 190, 84]];
  const PETALS: readonly Rgb[] = [[255, 255, 255], [250, 214, 72], [242, 140, 177], [180, 150, 240]];
  const CENTER: Rgb = [246, 190, 40];
  const blooms = Array.from({ length: 26 }, () => ({
    x: random() * SIZE,
    z: random() * SIZE,
    radius: 3 + random() * 2.5,
    petal: PETALS[Math.floor(random() * PETALS.length)] ?? PETALS[0] ?? [255, 255, 255],
    turn: random() * TAU,
  }));
  const grass = makeFbm(32, 8, 3);
  return paint((x, z) => {
    let color = ramp(GRASS, grass(x, z));
    for (const b of blooms) {
      const dx = wrap(x - b.x);
      const dz = wrap(z - b.z);
      const d = Math.hypot(dx, dz);
      if (d > b.radius + 1) continue;
      const petals = 0.6 + 0.4 * Math.cos((Math.atan2(dz, dx) + b.turn) * 5);
      if (d < b.radius * 0.35) color = CENTER;
      else if (d < b.radius * petals) color = b.petal;
    }
    return color;
  });
}

/** Winter: icy facets with bright edges and glints. */
function frost(): Painted {
  const random = createRandom(41);
  const points = Array.from({ length: 22 }, () => ({ x: random() * SIZE, z: random() * SIZE }));
  const ICE: readonly Rgb[] = [[150, 200, 232], [196, 228, 246], [236, 248, 255]];
  const shade = makeNoise(42, 4);
  const glints = Array.from({ length: 30 }, () => ({ x: random() * SIZE, z: random() * SIZE }));
  return paint((x, z) => {
    const [first, second] = cellular(points, x, z);
    const edge = clamp01(1 - (second - first) / 3);
    let color = mix(ramp(ICE, 0.2 + shade(x, z) * 0.5), [255, 255, 255], edge * 0.85);
    for (const g of glints) if (Math.hypot(wrap(x - g.x), wrap(z - g.z)) < 1.2) color = [255, 255, 255];
    return color;
  });
}

/** Desert: wind-carved layers of sandstone. */
function sandstone(): Painted {
  const LAYERS: readonly Rgb[] = [[214, 160, 98], [236, 196, 132], [196, 128, 78], [242, 214, 160], [222, 172, 108]];
  const warp = makeFbm(51, 4, 3);
  const grain = makeNoise(52, 32);
  return paint((x, z) => {
    const t = (z / SIZE) * 3 + warp(x, z) * 1.2;
    const band = t - Math.floor(t);
    return mix(ramp(LAYERS, band), [255, 236, 200], (grain(x, z) - 0.5) * 0.25);
  });
}

/** Jungle: overlapping leaves with pale veins. */
function leaves(): Painted {
  const random = createRandom(61);
  const BACK: Rgb = [24, 70, 34];
  const LEAF: readonly Rgb[] = [[46, 120, 52], [70, 150, 64], [36, 98, 46]];
  const VEIN: Rgb = [150, 206, 120];
  const blades = Array.from({ length: 30 }, () => ({
    x: random() * SIZE,
    z: random() * SIZE,
    length: 14 + random() * 10,
    width: 5 + random() * 3,
    angle: random() * TAU,
    tone: LEAF[Math.floor(random() * LEAF.length)] ?? LEAF[0] ?? [46, 120, 52],
  }));
  return paint((x, z) => {
    let color = BACK;
    for (const b of blades) {
      const dx = wrap(x - b.x);
      const dz = wrap(z - b.z);
      const along = dx * Math.cos(b.angle) + dz * Math.sin(b.angle);
      const across = -dx * Math.sin(b.angle) + dz * Math.cos(b.angle);
      const half = b.width * Math.sqrt(Math.max(0, 1 - (along / b.length) ** 2));
      if (Math.abs(along) > b.length || Math.abs(across) > half) continue;
      color = Math.abs(across) < 0.7 ? VEIN : mix(b.tone, [0, 0, 0], (Math.abs(across) / Math.max(1, half)) * 0.3);
    }
    return color;
  });
}

/** Lagoon: turquoise water with bright, rippling light. */
function lagoon(): Painted {
  const WATER: readonly Rgb[] = [[22, 128, 150], [40, 178, 190], [120, 220, 214]];
  const deep = makeFbm(71, 4, 3);
  const ripple = makeFbm(72, 8, 2);
  return paint((x, z) => {
    const base = ramp(WATER, deep(x, z));
    const light = 1 - Math.abs(Math.sin(ripple(x, z) * TAU * 3));
    return mix(base, [240, 255, 250], light ** 6 * 0.9);
  });
}

/** Volcano: dark basalt split by glowing magma. */
function magma(): Painted {
  const random = createRandom(81);
  const points = Array.from({ length: 18 }, () => ({ x: random() * SIZE, z: random() * SIZE }));
  const ROCK: readonly Rgb[] = [[30, 24, 24], [52, 40, 38], [70, 56, 50]];
  const HOT: readonly Rgb[] = [[200, 40, 10], [255, 120, 20], [255, 220, 120]];
  const shade = makeNoise(82, 8);
  const crack = (x: number, z: number) => {
    const [first, second] = cellular(points, x, z);
    return clamp01(1 - (second - first) / 2.5);
  };
  return paint(
    (x, z) => {
      const c = crack(x, z);
      return c > 0.2 ? ramp(HOT, c) : ramp(ROCK, shade(x, z));
    },
    (x, z) => {
      const c = crack(x, z);
      return c > 0.2 ? ramp(HOT, c) : [0, 0, 0];
    },
  );
}

/** Space: green and violet aurora curtains over a starry sky. */
function aurora(): Painted {
  const random = createRandom(91);
  const SKY: Rgb = [10, 12, 34];
  const CURTAIN: readonly Rgb[] = [[30, 220, 150], [80, 200, 240], [170, 90, 240]];
  const flow = makeFbm(92, 4, 2);
  const stars = Array.from({ length: 40 }, () => ({ x: random() * SIZE, z: random() * SIZE, size: 0.6 + random() * 0.8 }));
  const glow = (x: number, z: number): [number, Rgb] => {
    const wave = Math.sin((x / SIZE) * TAU * 2 + flow(x, z) * 6);
    const strength = clamp01(1 - Math.abs(z / SIZE - 0.5 - wave * 0.2) * 4) ** 2;
    return [strength, ramp(CURTAIN, flow(x, z))];
  };
  return paint(
    (x, z) => {
      const [strength, tint] = glow(x, z);
      let color = mix(SKY, tint, strength);
      for (const s of stars) if (Math.hypot(wrap(x - s.x), wrap(z - s.z)) < s.size) color = [255, 255, 255];
      return color;
    },
    (x, z) => {
      const [strength, tint] = glow(x, z);
      return mix([0, 0, 0], tint, strength);
    },
  );
}

const PAINTERS: Readonly<Record<PatternId, () => Painted>> = {
  leopard, zebra, neon, water, marble, fire, galaxy, glow,
  flowers, frost, sandstone, leaves, lagoon, magma, aurora,
};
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
