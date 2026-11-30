/**
 * The biome pictures of the menus, put together from the game's own pieces: every biome as a small floating island
 * (its tiles, its mechanic, its scenery) for the world map, and its decorations on their floating slabs for the level map.
 * Plain three.js objects; scripts/make-biome-art.mjs lights them like the game and renders them to PNG files.
 */
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type MeshStandardMaterialParameters,
  type Object3D,
} from 'three';

import { BIOMES, type BiomeId } from '../src/levels/biomes';
import { BIOME_THEMES, type ScenePalette } from '../src/scene/biomeThemes';
import { SLAB_HEIGHT, SLAB_SIZE, geometryOf, localMatrix, materialOf } from '../src/scene/decorationParts';
import { SCENERY, type DecorationKind } from '../src/scene/scenery';
import { screenBasis, type Vec3 as ViewVector } from '../src/scene/view';

type Vec3 = readonly [number, number, number];

/** Board tiles, as the game draws them (Board.tsx). */
const TILE_SIZE = 0.94;
const TILE_HEIGHT = 0.3;

/**
 * Pixel width of the pictures: sharp on a phone at three pixels per point and on a tablet at two, where the menus
 * are scaled up (the base island of a level map is 240 points at most on a phone).
 */
const ISLAND_PIXELS = 720;
const PROP_PIXELS = 224;
/** Empty border around the largest picture of a set, in world units. */
const MARGIN = 0.12;
/**
 * The pictures look at the island a little lower than the game's camera (CAMERA_DIRECTION), like the home screen does,
 * so the rock under the islands shows.
 */
const ART_DIRECTION: ViewVector = { x: 1, y: 0.9, z: 1 };
const BASIS = screenBasis(ART_DIRECTION);
/** How much flatter a circle on the ground looks from the camera. */
const GROUND_SQUASH = Math.hypot(BASIS.up.x, BASIS.up.z);
/** Screen height of a world point (world units), relative to the origin. */
const screenUp = (x: number, y: number, z: number) => x * BASIS.up.x + y * BASIS.up.y + z * BASIS.up.z;

// ---------------------------------------------------------------- pieces

/** A small repeatable random number in [0, 1) for a spot of a picture. */
function noise(x: number, z: number, salt: number): number {
  const v = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

/** `color` made darker (amount < 1) or lighter (amount > 1). */
function shade(color: string, amount: number): string {
  return `#${new Color(color).multiplyScalar(amount).getHexString()}`;
}

function paint(color: string, options: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.9, ...options });
}

function solid(
  geometry: BufferGeometry,
  material: MeshStandardMaterial,
  position: Vec3,
  { rotation = [0, 0, 0], scale = [1, 1, 1], cast = false, receive = true }: { rotation?: Vec3; scale?: Vec3; cast?: boolean; receive?: boolean } = {},
): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.scale.set(...scale);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/** One of the biome's decorations (scenery.ts), its feet at `at`. */
function decoration(kind: DecorationKind, at: Vec3, turn = 0, scale = 1): Group {
  const group = new Group();
  for (const part of kind.parts) {
    const mesh = new Mesh(geometryOf(part.shape), materialOf(part));
    mesh.applyMatrix4(localMatrix(part));
    mesh.castShadow = true;
    group.add(mesh);
  }
  group.position.set(...at);
  group.rotation.y = turn;
  group.scale.setScalar(scale);
  return group;
}

/** The floating slab a decoration stands on in the game, its top at `at`. */
function slab(palette: ScenePalette, at: Vec3, width = SLAB_SIZE, depth = SLAB_SIZE): Mesh {
  return solid(new BoxGeometry(width, SLAB_HEIGHT, depth), paint(palette.tileDark), [at[0], at[1] - SLAB_HEIGHT / 2, at[2]]);
}

/** A board tile, light and dark in a checker pattern like the boards in the game. */
function floorTile(palette: ScenePalette, x: number, z: number): Mesh {
  const color = (x + z) % 2 === 0 ? palette.tileLight : palette.tileDark;
  return solid(new BoxGeometry(TILE_SIZE, TILE_HEIGHT, TILE_SIZE), paint(color), [x, -TILE_HEIGHT / 2, z]);
}

/** The goal: a dark sunken tile; in the desert a tomb, sealed with a gold disc (Goal.tsx). */
function goal(palette: ScenePalette, x: number, z: number, tomb: boolean): Group {
  const group = new Group();
  group.add(solid(new BoxGeometry(TILE_SIZE, TILE_HEIGHT, TILE_SIZE), paint(palette.goal, { roughness: 1 }), [x, -TILE_HEIGHT / 2 - 0.05, z]));
  if (tomb) {
    group.add(solid(new BoxGeometry(TILE_SIZE * 0.96, 0.08, TILE_SIZE * 0.96), paint(palette.goalLid, { roughness: 0.7 }), [x, -0.04, z]));
    group.add(
      solid(new CylinderGeometry(0.2, 0.2, 0.03, 24), paint(palette.coin, { metalness: 0.9, roughness: 0.15, emissive: palette.coin, emissiveIntensity: 0.25 }), [
        x,
        0.01,
        z,
      ]),
    );
  }
  return group;
}

/** A cracked ice tile (Crumbles.tsx): three translucent fragments over a dark base that shows through the cracks. */
function iceTile(palette: ScenePalette, x: number, z: number): Group {
  const group = new Group();
  group.add(solid(new BoxGeometry(0.9, 0.05, 0.9), paint(palette.crumbleBase, { roughness: 1 }), [x, -0.27, z]));
  const half = 0.47;
  const gap = 0.03;
  const cut1 = (noise(x, z, 2) - 0.5) * 0.3;
  const cut2 = (noise(x, z, 3) - 0.5) * 0.4;
  const pieces: [number, number, number, number][] = [
    [-half, cut1 - gap, -half, half],
    [cut1 + gap, half, -half, cut2 - gap],
    [cut1 + gap, half, cut2 + gap, half],
  ];
  pieces.forEach(([x0, x1, z0, z1], i) => {
    const height = 0.24;
    const sink = 0.01 + noise(x, z, 10 + i) * 0.04;
    const color = i === 1 ? palette.crumbleDark : palette.crumble;
    group.add(
      solid(
        new BoxGeometry(x1 - x0, height, z1 - z0),
        paint(color, { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.88 }),
        [x + (x0 + x1) / 2, -height / 2 - sink, z + (z0 + z1) / 2],
        { rotation: [(noise(x, z, 20 + i) - 0.5) * 0.12, 0, (noise(x, z, 30 + i) - 0.5) * 0.12] },
      ),
    );
  });
  return group;
}

/** A gold coin hovering over a tile (Coins.tsx), turned almost to the camera so its face and rim both show. */
function coin(palette: ScenePalette, at: Vec3, size = 1): Group {
  const group = new Group();
  const gold = { metalness: 0.45, roughness: 0.3, emissive: palette.coin, emissiveIntensity: 0.35 };
  group.add(solid(new CylinderGeometry(0.26, 0.26, 0.07, 28), paint(palette.coin, gold), [0, 0, 0], { cast: true, receive: false }));
  group.add(
    solid(new CylinderGeometry(0.17, 0.17, 0.09, 28), paint(shade(palette.coin, 1.12), { ...gold, emissiveIntensity: 0.45 }), [0, 0, 0], {
      receive: false,
    }),
  );
  const facing = new Vector3(ART_DIRECTION.x, ART_DIRECTION.y * 0.6, ART_DIRECTION.z).normalize().applyAxisAngle(new Vector3(0, 1, 0), 0.45);
  group.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), facing));
  group.position.set(...at);
  group.scale.setScalar(size);
  return group;
}

/** A round wooden button in its socket (Buttons.tsx). */
function button(palette: ScenePalette, x: number, z: number, y = 0): Group {
  const group = new Group();
  group.add(solid(new CylinderGeometry(0.36, 0.38, 0.03, 32), paint(palette.socket), [x, y + 0.005, z]));
  group.add(solid(new CylinderGeometry(0.28, 0.3, 0.1, 32), paint(palette.switch), [x, y + 0.05, z], { cast: true }));
  group.add(
    solid(new CylinderGeometry(0.14, 0.14, 0.01, 24), paint(palette.switchLight, { emissive: palette.switchLight, emissiveIntensity: 0.3 }), [
      x,
      y + 0.105,
      z,
    ]),
  );
  return group;
}

/** A rope bridge over the gap at (x, z), running along x: planks between two ropes on posts. */
function ropeBridge(palette: ScenePalette, x: number, z: number): Group {
  const group = new Group();
  const planks = 5;
  for (let i = 0; i < planks; i++) {
    const px = x - 0.5 + (i + 0.5) / planks;
    const color = i % 2 === 0 ? palette.switch : palette.platformTop;
    group.add(solid(new BoxGeometry(0.16, 0.06, 0.62), paint(color), [px, -0.05 - Math.sin(((i + 0.5) / planks) * Math.PI) * 0.06, z], { cast: true }));
  }
  for (const side of [-0.34, 0.34]) {
    for (const end of [-0.5, 0.5]) {
      group.add(solid(new CylinderGeometry(0.03, 0.035, 0.36, 6), paint(palette.switch), [x + end, 0.12, z + side], { cast: true }));
    }
    group.add(
      solid(new CylinderGeometry(0.012, 0.012, 1.0, 5), paint(palette.switchLight), [x, 0.2, z + side], { rotation: [0, 0, Math.PI / 2], cast: true }),
    );
  }
  return group;
}

/** Still water in a channel cell, with a darker bed under it (the lagoon's raft channels). */
function water(palette: ScenePalette, x: number, z: number): Group {
  const group = new Group();
  group.add(solid(new BoxGeometry(1, 0.06, 1), paint(palette.crumbleBase, { roughness: 1 }), [x, -0.33, z]));
  group.add(
    solid(new BoxGeometry(1, 0.2, 1), paint(palette.rail, { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.8 }), [x, -0.2, z]),
  );
  return group;
}

/** A raft floating in the channel (Platforms.tsx). */
function raft(palette: ScenePalette, x: number, z: number): Group {
  const group = new Group();
  group.add(solid(new BoxGeometry(TILE_SIZE, 0.2, TILE_SIZE), paint(palette.platform), [x, -0.12, z], { cast: true }));
  group.add(solid(new BoxGeometry(TILE_SIZE * 0.7, 0.012, TILE_SIZE * 0.7), paint(palette.platformTop, { roughness: 0.85 }), [x, -0.014, z]));
  return group;
}

/** A stone of the lava rhythm (ShiftingTiles.tsx): risen and glowing, or sunk into the lava. */
function lavaStone(palette: ScenePalette, x: number, z: number, risen: boolean, color: string): Group {
  const group = new Group();
  if (risen) {
    group.add(
      solid(new BoxGeometry(TILE_SIZE, TILE_HEIGHT, TILE_SIZE), paint(color, { emissive: color, emissiveIntensity: 0.75 }), [x, -TILE_HEIGHT / 2, z], {
        cast: true,
      }),
    );
  } else {
    group.add(solid(new BoxGeometry(1, 0.1, 1), paint(palette.rhythmA, { emissive: palette.rhythmA, emissiveIntensity: 1.1 }), [x, -0.3, z]));
    group.add(solid(new BoxGeometry(0.66, 0.05, 0.66), paint(palette.socket), [x, -0.22, z]));
  }
  return group;
}

/** A portal pad (Teleports.tsx): a glowing disc in a ring of four little stones. */
function portal(palette: ScenePalette, x: number, z: number, y = 0): Group {
  const group = new Group();
  group.add(
    solid(new CylinderGeometry(0.3, 0.3, 0.02, 32), paint(palette.teleportGlow, { emissive: palette.teleport, emissiveIntensity: 1.3 }), [x, y + 0.012, z]),
  );
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    group.add(
      solid(
        new BoxGeometry(0.08, 0.06, 0.2),
        paint(palette.teleport, { roughness: 0.2, metalness: 0.6, emissive: palette.teleportGlow, emissiveIntensity: 0.4 }),
        [x + Math.cos(angle) * 0.36, y + 0.03, z + Math.sin(angle) * 0.36],
        { rotation: [0, -angle, 0], cast: true },
      ),
    );
  }
  return group;
}

// ---------------------------------------------------------------- landmarks: one bigger sight per biome

function snowman(at: Vec3, size: number): Group {
  const group = new Group();
  const snow = paint('#ffffff', { roughness: 0.95, flatShading: true });
  group.add(solid(new SphereGeometry(0.27, 10, 8), snow, [0, 0.24, 0], { cast: true }));
  group.add(solid(new SphereGeometry(0.2, 10, 8), snow, [0, 0.6, 0], { cast: true }));
  group.add(solid(new SphereGeometry(0.14, 10, 8), snow, [0, 0.87, 0], { cast: true }));
  group.add(solid(new ConeGeometry(0.035, 0.16, 6), paint('#f08a2c', { flatShading: true }), [0.15, 0.87, 0.15], { rotation: [Math.PI / 2, 0, -Math.PI / 4] }));
  for (const side of [-1, 1]) {
    group.add(solid(new SphereGeometry(0.022, 6, 4), paint('#2b2a2a'), [0.095 + side * 0.04, 0.93, 0.095 - side * 0.04]));
  }
  group.add(solid(new TorusGeometry(0.15, 0.035, 6, 16), paint('#d4573c', { flatShading: true }), [0, 0.76, 0], { rotation: [Math.PI / 2, 0, 0], cast: true }));
  group.position.set(...at);
  group.scale.setScalar(size);
  return group;
}

function pyramid(palette: ScenePalette, at: Vec3, size: number): Group {
  const group = new Group();
  const height = size * 1.05;
  group.add(
    solid(new ConeGeometry(size * Math.SQRT1_2, height, 4), paint(palette.crumble, { flatShading: true }), [0, height / 2, 0], {
      rotation: [0, Math.PI / 4, 0],
      cast: true,
    }),
  );
  // A gold capstone.
  const cap = 0.24;
  group.add(
    solid(
      new ConeGeometry(size * Math.SQRT1_2 * (cap / height) * 1.06, cap * 1.06, 4),
      paint(palette.coin, { metalness: 0.6, roughness: 0.3, emissive: palette.coin, emissiveIntensity: 0.3, flatShading: true }),
      [0, height - cap * 0.5, 0],
      { rotation: [0, Math.PI / 4, 0], cast: true },
    ),
  );
  group.position.set(...at);
  return group;
}

function volcanoPeak(palette: ScenePalette, at: Vec3): Group {
  const group = new Group();
  group.add(solid(new CylinderGeometry(0.26, 0.85, 1.15, 7), paint('#4a3a34', { flatShading: true }), [0, 0.575, 0], { cast: true }));
  group.add(solid(new CylinderGeometry(0.2, 0.2, 0.06, 7), paint(palette.rhythmA, { emissive: palette.rhythmA, emissiveIntensity: 1.6 }), [0, 1.13, 0]));
  // Lava running down the slope that faces the camera.
  const front = new Group();
  front.rotation.y = Math.PI / 4;
  front.add(
    solid(new BoxGeometry(0.12, 0.62, 0.05), paint(palette.rhythmB, { emissive: palette.rhythmA, emissiveIntensity: 1.2 }), [0, 0.8, 0.44], {
      rotation: [-0.47, 0, 0],
    }),
  );
  group.add(front);
  for (const [x, y, z, r] of [
    [0.05, 1.45, 0.02, 0.06],
    [-0.12, 1.68, 0.1, 0.045],
    [0.14, 1.86, -0.05, 0.035],
  ] as const) {
    group.add(solid(new OctahedronGeometry(r), paint(palette.rhythmB, { emissive: palette.rhythmA, emissiveIntensity: 1.5 }), [x, y, z], { receive: false }));
  }
  group.position.set(...at);
  return group;
}

function ringedPlanet(at: Vec3, size: number): Group {
  const group = new Group();
  group.add(solid(new SphereGeometry(0.3 * size, 14, 10), paint('#e9a86a', { flatShading: true, roughness: 0.8 }), [0, 0, 0], { cast: true }));
  group.add(
    solid(new TorusGeometry(0.48 * size, 0.035 * size, 6, 32), paint('#f3d8a0', { flatShading: true }), [0, 0, 0], {
      rotation: [1.25, 0, 0.35],
      cast: true,
    }),
  );
  group.position.set(...at);
  return group;
}

function star(at: Vec3, size: number): Mesh {
  return solid(new OctahedronGeometry(size), paint('#ffe27a', { emissive: '#ffd84a', emissiveIntensity: 0.9, flatShading: true }), at, {
    rotation: [0, Math.PI / 4, 0],
    receive: false,
  });
}

// ---------------------------------------------------------------- islands

/**
 * An island drawn as text, one character per tile (rows run along x, the first row is the farthest back):
 * '.' floor, 'T'/'U' a tall decoration (first/second kind), 's'/'f' a small one (first/second kind), 'G' the goal,
 * 'I' cracked ice, 'C' a coin over the floor, 'B' a button, '=' a rope bridge, '~' water, 'R' a raft,
 * 'L'/'K' risen lava stones, 'l' a sunken one, 'P' a portal, ' ' empty sky.
 */
export interface IslandPlan {
  readonly map: readonly string[];
  /** The tile the player's block stands on when the biome is the one being played (column, row). */
  readonly stand: readonly [number, number];
  /** Extra sights and floating pieces, placed by hand. */
  readonly extras?: (palette: ScenePalette) => Object3D[];
}

export const ISLANDS: Readonly<Record<BiomeId, IslandPlan>> = {
  meadow: {
    map: ['TT.s', 'T..f', '.f.s', 's.G.'],
    stand: [2, 2],
    extras: () => [],
  },
  winter: {
    map: ['TT..', 'T.I.', '.II.', 'f.sG'],
    stand: [3, 2],
    extras: () => [snowman([3, 0, 0.05], 1.3)],
  },
  desert: {
    map: ['...T', '..Cs', 'T.G.', 'f.C.'],
    stand: [3, 2],
    extras: (p) => [pyramid(p, [0.5, 0, 0.5], 1.6)],
  },
  jungle: {
    map: ['TT. T', 'T.B=.', 's..', '.fG'],
    stand: [2, 2],
    extras: () => [],
  },
  lagoon: {
    map: ['T.~T', '.s~.', 'f.R.', '.G~s'],
    stand: [2, 2],
    extras: () => [],
  },
  volcano: {
    map: ['..TU', '...L', 'sKl.', 'Ul.G'],
    stand: [3, 2],
    extras: (p) => [volcanoPeak(p, [0.5, 0, 0.5])],
  },
  space: {
    map: ['Tf.  ', '.s. P', 'P.G T'],
    stand: [2, 1],
    extras: () => [ringedPlanet([2.2, 1.15, -0.9], 1.1), star([-0.5, 1.2, 1.9], 0.15), star([0.2, 1.1, -0.6], 0.12), star([4.5, 0.8, 2.6], 0.11)],
  },
};

function tall(id: BiomeId, variant: number): DecorationKind {
  const list = SCENERY[id].tall;
  const kind = list[variant] ?? list[0];
  if (!kind) throw new Error(`${id} has no tall decoration`);
  return kind;
}

function small(id: BiomeId, variant: number): DecorationKind {
  const list = SCENERY[id].small;
  const kind = list[variant] ?? list[0];
  if (!kind) throw new Error(`${id} has no small decoration`);
  return kind;
}

/**
 * The rock under a run of tiles (a rectangle), so the island floats like the one on the home screen: a band of soil
 * under the tiles, a point long enough to show below the island's front corner, and two shorter ones under its front edges.
 */
function underside(palette: ScenePalette, cells: readonly (readonly [number, number])[]): Group {
  const xs = cells.map(([x]) => x);
  const zs = cells.map(([, z]) => z);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const z0 = Math.min(...zs);
  const z1 = Math.max(...zs);
  const halfX = (x1 - x0) / 2 + 0.46;
  const halfZ = (z1 - z0) / 2 + 0.46;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const top = -TILE_HEIGHT;
  const band = 0.22;
  const group = new Group();
  group.add(solid(new BoxGeometry(halfX * 2, band, halfZ * 2), paint(shade(palette.groundLight, 0.92), { roughness: 1 }), [cx, top - band / 2, cz]));

  /** An upside-down pyramid hanging from the band, its base `wide` × `deep` half-sizes. */
  const point = (color: string, x: number, z: number, wide: number, deep: number, length: number, sides: number, turn: number) => {
    const stretch = new Group();
    stretch.position.set(x, top - band - length / 2 + 0.01, z);
    stretch.rotation.x = Math.PI;
    stretch.scale.set(wide, 1, deep);
    stretch.add(solid(new ConeGeometry(Math.SQRT2, length, sides), paint(color, { roughness: 1, flatShading: true }), [0, 0, 0], { rotation: [0, turn, 0] }));
    return stretch;
  };
  // Long enough for its tip to show a little below the front corner.
  const corner = screenUp(halfX, top - band, halfZ);
  const length = Math.max(1, (corner - 0.75) / -BASIS.up.y + (top - band));
  group.add(point(palette.groundLight, cx, cz, halfX * 0.98, halfZ * 0.98, length, 4, Math.PI / 4));
  const darker = shade(palette.groundLight, 0.8);
  group.add(point(darker, cx + halfX * 0.15, cz + halfZ * 0.62, halfX * 0.4, halfZ * 0.3, length * 0.55, 5, 0.3));
  group.add(point(darker, cx + halfX * 0.62, cz + halfZ * 0.1, halfX * 0.3, halfZ * 0.4, length * 0.45, 5, 1.1));
  return group;
}

function island(id: BiomeId): { model: Group; stand: Vec3 } {
  const { palette, signature } = BIOME_THEMES[id];
  const plan = ISLANDS[id];
  const root = new Group();
  const land: [number, number][] = [];
  plan.map.forEach((row, z) => {
    [...row].forEach((char, x) => {
      if (char === ' ') return;
      const turn = noise(x, z, 1) * Math.PI * 2;
      const big = 0.95 + noise(x, z, 4) * 0.2;
      const floorAnd = (...objects: Object3D[]) => {
        root.add(floorTile(palette, x, z), ...objects);
        land.push([x, z]);
      };
      switch (char) {
        case '.':
          return floorAnd();
        case 'T':
          return floorAnd(decoration(tall(id, 0), [x, 0, z], turn, big));
        case 'U':
          return floorAnd(decoration(tall(id, 1), [x, 0, z], turn, big));
        case 's':
          return floorAnd(decoration(small(id, 0), [x, 0, z], turn, 1.1));
        case 'f':
          return floorAnd(decoration(small(id, 1), [x, 0, z], turn, 1.1));
        case 'G':
          land.push([x, z]);
          return root.add(goal(palette, x, z, signature === 'coin'));
        case 'I':
          land.push([x, z]);
          return root.add(iceTile(palette, x, z));
        case 'C':
          return floorAnd(coin(palette, [x, 0.5, z]));
        case 'B':
          return floorAnd(button(palette, x, z));
        case '=':
          return root.add(ropeBridge(palette, x, z));
        case '~':
          land.push([x, z]);
          return root.add(water(palette, x, z));
        case 'R':
          land.push([x, z]);
          return root.add(water(palette, x, z), raft(palette, x, z));
        case 'L':
          land.push([x, z]);
          return root.add(lavaStone(palette, x, z, true, palette.rhythmA));
        case 'K':
          land.push([x, z]);
          return root.add(lavaStone(palette, x, z, true, palette.rhythmB));
        case 'l':
          land.push([x, z]);
          return root.add(lavaStone(palette, x, z, false, palette.rhythmA));
        case 'P':
          return floorAnd(portal(palette, x, z));
        default:
          throw new Error(`${id}: unknown tile '${char}'`);
      }
    });
  });
  for (const part of islandsOf(land)) root.add(underside(palette, part));
  const extras = plan.extras?.(palette) ?? [];
  if (extras.length > 0) root.add(...extras);
  // Centre the island on the origin, so every island sits in the middle of its picture.
  const xs = land.map(([x]) => x);
  const zs = land.map(([, z]) => z);
  root.position.set(-(Math.min(...xs) + Math.max(...xs)) / 2, 0, -(Math.min(...zs) + Math.max(...zs)) / 2);
  const centred = new Group();
  centred.add(root);
  const [sx, sz] = plan.stand;
  return { model: centred, stand: [sx + root.position.x, 0, sz + root.position.z] };
}

/** The separate pieces of land (cells touching side by side), each gets its own rocky underside. */
export function islandsOf(cells: readonly [number, number][]): [number, number][][] {
  const left = new Set(cells.map(([x, z]) => `${x},${z}`));
  const parts: [number, number][][] = [];
  for (const [x, z] of cells) {
    if (!left.has(`${x},${z}`)) continue;
    const part: [number, number][] = [];
    const queue: [number, number][] = [[x, z]];
    left.delete(`${x},${z}`);
    while (queue.length > 0) {
      const cell = queue.pop();
      if (!cell) break;
      part.push(cell);
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const key = `${cell[0] + dx},${cell[1] + dz}`;
        if (left.delete(key)) queue.push([cell[0] + dx, cell[1] + dz]);
      }
    }
    parts.push(part);
  }
  return parts;
}

// ---------------------------------------------------------------- props: decorations for the level map

/** A decoration on its floating slab, as it stands around the boards in the game. */
function onSlab(palette: ScenePalette, kind: DecorationKind, turn: number, scale = 1): Group {
  const group = new Group();
  group.add(slab(palette, [0, 0, 0]), decoration(kind, [0, 0, 0], turn, scale));
  return group;
}

/** The biome's mechanic as one floating piece. */
function signaturePiece(id: BiomeId): Group {
  const { palette } = BIOME_THEMES[id];
  const group = new Group();
  switch (id) {
    case 'meadow':
      group.add(slab(palette, [0, 0, 0], 0.9, 0.9), decoration(tall(id, 0), [-0.12, 0, -0.12], 0.5, 0.8), decoration(small(id, 1), [0.2, 0, 0.22], 1.2));
      break;
    case 'winter':
      group.add(iceTile(palette, 0, 0));
      break;
    case 'desert':
      group.add(slab(palette, [0, 0, 0]), coin(palette, [0, 0.5, 0], 1.25));
      break;
    case 'jungle':
      group.add(slab(palette, [0, 0, 0]), button(palette, 0, 0));
      break;
    case 'lagoon':
      group.add(water(palette, 0, 0), raft(palette, 0, 0));
      break;
    case 'volcano': {
      // A stone rising out of a lava pool in a basalt slab, embers above.
      const hot = (color: string, glow: number) => paint(color, { emissive: color, emissiveIntensity: glow });
      group.add(slab(palette, [0, 0, 0], 0.9, 0.9));
      group.add(solid(new BoxGeometry(0.66, 0.04, 0.66), hot(palette.rhythmA, 1.3), [0, 0.005, 0]));
      group.add(solid(new BoxGeometry(0.42, 0.26, 0.42), hot(palette.rhythmB, 0.8), [0, 0.1, 0], { cast: true }));
      for (const [x, y, z, r] of [
        [0.12, 0.55, 0.05, 0.045],
        [-0.1, 0.72, 0.12, 0.035],
      ] as const) {
        group.add(solid(new OctahedronGeometry(r), hot(palette.rhythmB, 1.5), [x, y, z], { receive: false }));
      }
      break;
    }
    case 'space':
      group.add(slab(palette, [0, 0, 0]), portal(palette, 0, 0));
      break;
  }
  return group;
}

function propsOf(id: BiomeId): Group[] {
  const { palette } = BIOME_THEMES[id];
  const { small: smalls, tall: talls } = SCENERY[id];
  const third = smalls.length > 1 ? onSlab(palette, small(id, 1), 0.3, 1.35) : onSlab(palette, tall(id, talls.length - 1), 0.3);
  return [onSlab(palette, tall(id, 0), 0.6), onSlab(palette, small(id, 0), 1.9, 1.35), third, signaturePiece(id)];
}

// ---------------------------------------------------------------- framing and jobs

/** What the renderer needs for one picture. */
export interface ArtJob {
  /** File name under assets/biomes. */
  readonly file: string;
  /** The model (Object3D.toJSON()); null for the shadow picture. */
  readonly model: unknown;
  readonly width: number;
  readonly height: number;
  /** Orthographic view around `target`, looking along the game's camera direction; extents in world units. */
  readonly camera: {
    readonly target: Vec3;
    readonly direction: Vec3;
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
  };
  /** The game's lights in the biome's colours. */
  readonly light: { readonly sky: string; readonly ground: string; readonly sun: string; readonly reach: number };
  /** A soft shadow on the ground, in pixels. */
  readonly shadow: { readonly x: number; readonly y: number; readonly rx: number; readonly ry: number; readonly opacity: number } | null;
}

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}


/** The extents of a model on screen around the origin (world units). */
function screenBounds(model: Object3D): Bounds {
  model.updateMatrixWorld(true);
  const bounds: Bounds = { left: Infinity, right: -Infinity, top: -Infinity, bottom: Infinity };
  const v = new Vector3();
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const position = (node.geometry as BufferGeometry).getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld);
      const x = v.x * BASIS.right.x + v.y * BASIS.right.y + v.z * BASIS.right.z;
      const y = v.x * BASIS.up.x + v.y * BASIS.up.y + v.z * BASIS.up.z;
      bounds.left = Math.min(bounds.left, x);
      bounds.right = Math.max(bounds.right, x);
      bounds.top = Math.max(bounds.top, y);
      bounds.bottom = Math.min(bounds.bottom, y);
    }
  });
  return bounds;
}

/** One frame for a whole set, so every picture of the set has the same scale and the same anchor. */
function commonFrame(models: readonly Object3D[], symmetric: boolean): Bounds {
  const all = models.map(screenBounds);
  const frame: Bounds = {
    left: Math.min(...all.map((b) => b.left)) - MARGIN,
    right: Math.max(...all.map((b) => b.right)) + MARGIN,
    top: Math.max(...all.map((b) => b.top)) + MARGIN,
    bottom: Math.min(...all.map((b) => b.bottom)) - MARGIN,
  };
  if (symmetric) {
    const half = Math.max(-frame.left, frame.right);
    frame.left = -half;
    frame.right = half;
  }
  return frame;
}

/** The size of a set's pictures, and where in them (pixels from the top left) the world origin lands. */
export interface ArtFrame {
  readonly width: number;
  readonly height: number;
  readonly originX: number;
  readonly originY: number;
}

function jobsFor(
  set: readonly { file: string; id: BiomeId; model: Object3D }[],
  pixels: number,
  shadow: (pixel: (point: Vec3) => readonly [number, number], scale: number) => ArtJob['shadow'],
): { jobs: ArtJob[]; frame: ArtFrame; pixel: (point: Vec3) => readonly [number, number] } {
  const frame = commonFrame(
    set.map((s) => s.model),
    true,
  );
  const scale = pixels / (frame.right - frame.left);
  const height = Math.round((frame.top - frame.bottom) * scale);
  /** Where a world point lands in the picture, in pixels from its top left corner. */
  const pixel = ([x, y, z]: Vec3) => {
    const across = x * BASIS.right.x + y * BASIS.right.y + z * BASIS.right.z;
    const up = x * BASIS.up.x + y * BASIS.up.y + z * BASIS.up.z;
    return [(across - frame.left) * scale, (frame.top - up) * scale] as const;
  };
  const [originX, originY] = pixel([0, 0, 0]);
  const jobs = set.map(({ file, id, model }): ArtJob => {
    const { palette } = BIOME_THEMES[id];
    return {
      file,
      model: model.toJSON(),
      width: pixels,
      height,
      camera: {
        target: [0, 0, 0],
        direction: [ART_DIRECTION.x, ART_DIRECTION.y, ART_DIRECTION.z],
        ...frame,
      },
      light: { sky: palette.skyLight, ground: palette.groundLight, sun: palette.sun, reach: 6 },
      shadow: shadow(pixel, scale),
    };
  });
  return { jobs, frame: { width: pixels, height, originX: Math.round(originX), originY: Math.round(originY) }, pixel };
}

/**
 * Every picture: per biome one island (`<biome>-island.png`, the island's middle at the origin) and four decorations
 * (`<biome>-prop-<n>.png`, the top of the slab at the origin), with the frames of both sets and the spot on each
 * island where the player's block stands.
 */
export function biomeArt(): {
  jobs: ArtJob[];
  frames: { island: ArtFrame; prop: ArtFrame; stands: Record<BiomeId, readonly [number, number]> };
} {
  const built = BIOMES.map(({ id }) => ({ id, ...island(id) }));
  const islands = jobsFor(
    built.map(({ id, model }) => ({ file: `${id}-island.png`, id, model })),
    ISLAND_PIXELS,
    // Islands float: their shadow is a picture of its own, so the island can bob above it.
    () => null,
  );
  const props = jobsFor(
    BIOMES.flatMap(({ id }) => propsOf(id).map((model, n) => ({ file: `${id}-prop-${n}.png`, id, model }))),
    PROP_PIXELS,
    (pixel, scale) => {
      // Props stand still: a faint shadow on the ground a little under the slab.
      const [x, y] = pixel([0, -0.7, 0]);
      return { x, y, rx: 0.5 * scale, ry: 0.5 * scale * GROUND_SQUASH, opacity: 0.16 };
    },
  );
  // Where the player's block stands on each island, in pixels of its picture.
  const stands = {} as Record<BiomeId, readonly [number, number]>;
  for (const { id, stand } of built) {
    const [x, y] = islands.pixel(stand);
    stands[id] = [Math.round(x), Math.round(y)];
  }
  return { jobs: [...islands.jobs, ...props.jobs], frames: { island: islands.frame, prop: props.frame, stands } };
}

/** The shadow under a floating island: a soft ellipse. */
export const ISLAND_SHADOW = { file: 'island-shadow.png', width: 384, height: 96 } as const;
