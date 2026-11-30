import type { BiomeId } from '../levels/biomes';

/**
 * What stands around the board in each biome, and the weather over it. Plain data: every decoration is a few
 * simple shapes (heights in tile units, standing on y = 0), drawn by Decorations.tsx; the weather by Weather.tsx.
 */

type Vec3 = readonly [number, number, number];

export type Shape =
  | { readonly kind: 'box'; readonly size: Vec3 }
  | { readonly kind: 'cylinder'; readonly top: number; readonly bottom: number; readonly height: number; readonly segments?: number }
  | { readonly kind: 'cone'; readonly radius: number; readonly height: number; readonly segments?: number }
  | { readonly kind: 'sphere'; readonly radius: number }
  | { readonly kind: 'octahedron'; readonly radius: number }
  | { readonly kind: 'dodecahedron'; readonly radius: number }
  | { readonly kind: 'torus'; readonly radius: number; readonly tube: number };

export interface Part {
  readonly shape: Shape;
  readonly position: Vec3;
  readonly rotation?: Vec3;
  readonly scale?: Vec3;
  readonly color: string;
  /** Glow strength (the part glows in its own colour). */
  readonly glow?: number;
  readonly opacity?: number;
}

export interface DecorationKind {
  readonly parts: readonly Part[];
}

export interface WeatherSpec {
  readonly color: string;
  readonly count: number;
  readonly size: number;
  /** Units per second; the weather drifts through a box around the board and wraps around. */
  readonly velocity: Vec3;
  /** Sideways sway amplitude. */
  readonly sway: number;
  /** Flat flakes that tumble (leaves) instead of round specks. */
  readonly flat?: boolean;
  /** Specks pulse in size (stars, embers). */
  readonly twinkle?: boolean;
  readonly opacity: number;
}

export interface Scenery {
  readonly tall: readonly DecorationKind[];
  readonly small: readonly DecorationKind[];
  readonly weather: WeatherSpec;
}

const cyl = (top: number, bottom: number, height: number, segments = 8): Shape => ({ kind: 'cylinder', top, bottom, height, segments });
const cone = (radius: number, height: number, segments = 8): Shape => ({ kind: 'cone', radius, height, segments });
const ball = (radius: number): Shape => ({ kind: 'sphere', radius });

export const SCENERY: Readonly<Record<BiomeId, Scenery>> = {
  meadow: {
    tall: [
      {
        parts: [
          { shape: cyl(0.07, 0.1, 0.5), position: [0, 0.25, 0], color: '#8a6a46' },
          { shape: ball(0.36), position: [0, 0.75, 0], color: '#7cb342' },
          { shape: ball(0.22), position: [0.18, 0.6, 0.1], color: '#8cc152' },
        ],
      },
    ],
    small: [
      { parts: [{ shape: ball(0.22), position: [0, 0.14, 0], scale: [1, 0.75, 1], color: '#6fa83f' }] },
      {
        parts: [
          { shape: cyl(0.02, 0.02, 0.24), position: [0, 0.12, 0], color: '#5a8f2f' },
          { shape: ball(0.08), position: [0, 0.27, 0], color: '#f2c94c' },
          { shape: cyl(0.02, 0.02, 0.18), position: [0.12, 0.09, 0.05], color: '#5a8f2f' },
          { shape: ball(0.07), position: [0.12, 0.2, 0.05], color: '#f28cb1' },
        ],
      },
    ],
    weather: { color: '#fff8c8', count: 24, size: 0.07, velocity: [0.12, 0.08, 0.05], sway: 0.25, opacity: 0.85 },
  },
  winter: {
    tall: [
      {
        parts: [
          { shape: cyl(0.05, 0.07, 0.22), position: [0, 0.11, 0], color: '#6b4f36' },
          { shape: cone(0.34, 0.5), position: [0, 0.42, 0], color: '#2f6b4f' },
          { shape: cone(0.25, 0.4), position: [0, 0.7, 0], color: '#357a5a' },
          { shape: cone(0.12, 0.18), position: [0, 0.92, 0], color: '#ffffff' },
        ],
      },
    ],
    small: [
      { parts: [{ shape: ball(0.26), position: [0, 0.04, 0], scale: [1, 0.5, 1], color: '#ffffff' }] },
      {
        parts: [
          { shape: { kind: 'octahedron', radius: 0.17 }, position: [0, 0.22, 0], scale: [0.6, 1.4, 0.6], color: '#bfe3f4', opacity: 0.85 },
          { shape: { kind: 'octahedron', radius: 0.11 }, position: [0.13, 0.14, 0.06], scale: [0.6, 1.4, 0.6], color: '#d8f0fb', opacity: 0.85 },
        ],
      },
    ],
    weather: { color: '#ffffff', count: 55, size: 0.085, velocity: [0.15, -0.55, 0.1], sway: 0.3, opacity: 0.95 },
  },
  desert: {
    tall: [
      {
        parts: [
          { shape: cyl(0.12, 0.12, 0.8), position: [0, 0.4, 0], color: '#5f9a4a' },
          { shape: cyl(0.07, 0.07, 0.22), position: [0.16, 0.42, 0], rotation: [0, 0, Math.PI / 2], color: '#5f9a4a' },
          { shape: cyl(0.07, 0.07, 0.26), position: [0.26, 0.55, 0], color: '#5f9a4a' },
          { shape: cyl(0.06, 0.06, 0.2), position: [-0.15, 0.32, 0], rotation: [0, 0, Math.PI / 2], color: '#5f9a4a' },
          { shape: cyl(0.06, 0.06, 0.22), position: [-0.24, 0.43, 0], color: '#5f9a4a' },
        ],
      },
    ],
    small: [
      { parts: [{ shape: { kind: 'dodecahedron', radius: 0.18 }, position: [0, 0.1, 0], scale: [1, 0.7, 1], color: '#c9a46a' }] },
      {
        parts: [
          { shape: { kind: 'dodecahedron', radius: 0.13 }, position: [0, 0.07, 0], scale: [1, 0.7, 1], color: '#b88d55' },
          { shape: { kind: 'dodecahedron', radius: 0.09 }, position: [0.16, 0.05, 0.08], scale: [1, 0.7, 1], color: '#d6b47a' },
        ],
      },
    ],
    weather: { color: '#e8cf9a', count: 45, size: 0.05, velocity: [1.4, 0.05, 0.6], sway: 0.15, opacity: 0.75 },
  },
  jungle: {
    tall: [
      {
        parts: [
          { shape: cyl(0.09, 0.12, 0.8), position: [0, 0.4, 0], color: '#6b4a2e' },
          { shape: ball(0.4), position: [0, 0.95, 0], scale: [1, 0.7, 1], color: '#2f7d3a' },
          { shape: ball(0.27), position: [0.22, 0.78, 0.1], color: '#3f8f4a' },
        ],
      },
    ],
    small: [
      { parts: [{ shape: cone(0.2, 0.34, 6), position: [0, 0.17, 0], color: '#4a9a52' }] },
      {
        parts: [
          { shape: cyl(0.04, 0.05, 0.15), position: [0, 0.07, 0], color: '#efe3cf' },
          { shape: ball(0.12), position: [0, 0.17, 0], scale: [1, 0.6, 1], color: '#d4573c' },
        ],
      },
    ],
    weather: { color: '#5fae4f', count: 22, size: 0.12, velocity: [0.2, -0.35, 0.15], sway: 0.4, flat: true, opacity: 0.95 },
  },
  lagoon: {
    tall: [
      {
        parts: [
          { shape: cyl(0.06, 0.09, 0.9), position: [0.05, 0.45, 0], rotation: [0, 0, -0.12], color: '#a07a4a' },
          { shape: { kind: 'box', size: [0.7, 0.03, 0.16] }, position: [0.1, 0.92, 0], rotation: [0, 0, -0.25], color: '#3f9a4a' },
          { shape: { kind: 'box', size: [0.7, 0.03, 0.16] }, position: [0.1, 0.92, 0], rotation: [0, 2.1, -0.25], color: '#4aa856' },
          { shape: { kind: 'box', size: [0.7, 0.03, 0.16] }, position: [0.1, 0.92, 0], rotation: [0, 4.2, -0.25], color: '#3f9a4a' },
          { shape: ball(0.06), position: [0.1, 0.86, 0.04], color: '#6b4a2e' },
        ],
      },
    ],
    small: [
      { parts: [{ shape: ball(0.12), position: [0, 0.05, 0], scale: [1.2, 0.5, 1], color: '#f2b8a0' }] },
      {
        parts: [
          { shape: cone(0.09, 0.3, 6), position: [0, 0.15, 0], color: '#ff7f6a' },
          { shape: cone(0.07, 0.22, 6), position: [0.1, 0.11, 0.05], color: '#ffa26a' },
        ],
      },
    ],
    weather: { color: '#ffffff', count: 26, size: 0.08, velocity: [0.05, 0.35, 0.05], sway: 0.2, opacity: 0.55 },
  },
  volcano: {
    tall: [
      {
        parts: [
          { shape: cone(0.3, 0.9, 6), position: [0, 0.45, 0], color: '#3a2c28' },
          { shape: ball(0.07), position: [0, 0.88, 0], color: '#ff6a1f', glow: 1.6 },
        ],
      },
      { parts: [{ shape: cyl(0.17, 0.17, 0.7, 6), position: [0, 0.35, 0], color: '#4a3a34' }] },
    ],
    small: [
      { parts: [{ shape: { kind: 'dodecahedron', radius: 0.16 }, position: [0, 0.1, 0], color: '#7a3a20', glow: 0.5 }] },
    ],
    weather: { color: '#ff8a3a', count: 40, size: 0.07, velocity: [0.08, 0.6, 0.05], sway: 0.2, twinkle: true, opacity: 0.95 },
  },
  space: {
    tall: [
      {
        parts: [
          { shape: { kind: 'octahedron', radius: 0.25 }, position: [0, 0.45, 0], scale: [0.6, 1.8, 0.6], color: '#b48cff', glow: 0.5 },
          { shape: { kind: 'octahedron', radius: 0.15 }, position: [0.18, 0.25, 0.05], scale: [0.6, 1.6, 0.6], color: '#d6b8ff', glow: 0.4 },
        ],
      },
    ],
    small: [
      { parts: [{ shape: { kind: 'dodecahedron', radius: 0.15 }, position: [0, 0.08, 0], color: '#9e9ab8' }] },
      {
        parts: [
          { shape: ball(0.13), position: [0, 0.38, 0], color: '#e9a86a' },
          { shape: { kind: 'torus', radius: 0.2, tube: 0.018 }, position: [0, 0.38, 0], rotation: [1.2, 0, 0.3], color: '#f3d8a0' },
        ],
      },
    ],
    weather: { color: '#ffffff', count: 50, size: 0.06, velocity: [0, 0, 0], sway: 0, twinkle: true, opacity: 1 },
  },
};
