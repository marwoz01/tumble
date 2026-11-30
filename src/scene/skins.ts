import type { Localized } from '../i18n/language';
import type { BiomeId } from '../levels/biomes';
import type { PatternId } from './patterns';

/**
 * Block skins. Plain data (three is only needed for patterns, painted on demand in patterns.ts).
 * `cost` is in wallet coins. Secret skins are hidden until their code is entered; only a hash of the code is stored.
 */
export type SkinParticles = 'embers' | 'bubbles' | 'sparkles' | 'glints';

export interface Skin {
  readonly id: string;
  readonly name: Localized;
  readonly cost: number;
  /** Base colour (plain skins) or the swatch colour (patterned ones). */
  readonly color: string;
  readonly metalness: number;
  readonly roughness: number;
  readonly pattern?: PatternId;
  /** Pattern repeats per block unit; bigger = finer pattern. */
  readonly scale?: number;
  /** Glow: emissive tint and strength (the pattern's emissive map decides where it glows). */
  readonly emissive?: string;
  readonly emissiveIntensity?: number;
  /** Glow breathing speed (radians per second); 0 = steady. */
  readonly pulse?: number;
  /** Texture drift in repeats per second (water ripples, rising flames). */
  readonly flow?: readonly [number, number];
  readonly opacity?: number;
  /** A small light that travels with the block and tints the board. */
  readonly light?: string;
  readonly particles?: SkinParticles;
  /** Colour cycles through the rainbow. */
  readonly rainbow?: boolean;
  /** Colours for the flat swatch on the skins screen. */
  readonly swatch: readonly string[];
  /** Hash (`codeHash`) of the code that unlocks this hidden skin. */
  readonly secretCode?: number;
  /** Earned by finishing every level of this biome; cannot be bought. */
  readonly biome?: BiomeId;
}

export const SKINS: readonly Skin[] = [
  { id: 'classic', name: { pl: 'Klasyczny', en: 'Classic' }, cost: 0, color: '#d4573c', metalness: 0.05, roughness: 0.55, swatch: ['#d4573c'] },
  { id: 'mint', name: { pl: 'Miętowy', en: 'Mint' }, cost: 100, color: '#3fae8c', metalness: 0.05, roughness: 0.5, swatch: ['#3fae8c'] },
  {
    id: 'zebra', name: { pl: 'Zebra', en: 'Zebra' }, cost: 200, color: '#f4f1ea', metalness: 0, roughness: 0.75,
    pattern: 'zebra', scale: 0.6, swatch: ['#f4f1ea', '#1a181a'],
  },
  {
    id: 'marble', name: { pl: 'Marmur', en: 'Marble' }, cost: 300, color: '#eeebe5', metalness: 0.1, roughness: 0.2,
    pattern: 'marble', scale: 0.5, particles: 'glints', swatch: ['#eeebe5', '#7a7f8c'],
  },
  {
    id: 'neon', name: { pl: 'Neon', en: 'Neon' }, cost: 450, color: '#0c0e1e', metalness: 0.3, roughness: 0.25,
    pattern: 'neon', scale: 1, emissive: '#ffffff', emissiveIntensity: 2.2, pulse: 3, light: '#46fff0',
    swatch: ['#0c0e1e', '#46fff0'],
  },
  {
    id: 'water', name: { pl: 'Wodny', en: 'Water' }, cost: 600, color: '#2896d7', metalness: 0.1, roughness: 0.08,
    pattern: 'water', scale: 0.55, flow: [0.06, 0.1], opacity: 0.82, particles: 'bubbles',
    swatch: ['#1c5aa0', '#2896d7', '#d7f5ff'],
  },
  {
    id: 'fire', name: { pl: 'Ognisty', en: 'Fire' }, cost: 800, color: '#eb5a0a', metalness: 0, roughness: 0.6,
    pattern: 'fire', scale: 0.6, emissive: '#ffffff', emissiveIntensity: 1.6, pulse: 9, flow: [0.02, 0.45],
    light: '#ff7a1a', particles: 'embers', swatch: ['#8c1406', '#eb500a', '#ffaa1e', '#fff096'],
  },
  {
    id: 'galaxy', name: { pl: 'Kosmiczny', en: 'Galaxy' }, cost: 1050, color: '#28145a', metalness: 0.2, roughness: 0.35,
    pattern: 'galaxy', scale: 0.55, emissive: '#ffffff', emissiveIntensity: 1.4, pulse: 2, flow: [0.015, 0.01],
    particles: 'sparkles', swatch: ['#080618', '#28145a', '#8232a0', '#ffffff'],
  },
  {
    id: 'glow', name: { pl: 'Świecący', en: 'Glow' }, cost: 1350, color: '#6ee63c', metalness: 0, roughness: 0.4,
    pattern: 'glow', scale: 0.55, emissive: '#ffffff', emissiveIntensity: 1.5, pulse: 2.5, light: '#7dff4a',
    swatch: ['#143214', '#6ee63c', '#e6ffaa'],
  },
  {
    id: 'gold', name: { pl: 'Złoty', en: 'Gold' }, cost: 1700, color: '#e1a92a', metalness: 0.85, roughness: 0.2,
    particles: 'glints', swatch: ['#e1a92a', '#fff0b0'],
  },
  {
    id: 'rainbow', name: { pl: 'Tęczowy', en: 'Rainbow' }, cost: 2100, color: '#ff4f6d', metalness: 0.1, roughness: 0.35,
    emissiveIntensity: 0.25, rainbow: true, particles: 'sparkles',
    swatch: ['#ff4f6d', '#ffb23f', '#ffe14d', '#4fd97b', '#4fa8ff', '#9b6bff'],
  },
  // Biome skins: the reward for finishing all ten levels of a biome.
  {
    id: 'meadow', name: { pl: 'Łąkowy', en: 'Meadow' }, cost: 0, color: '#70a842', metalness: 0, roughness: 0.85,
    pattern: 'flowers', scale: 0.5, biome: 'meadow', swatch: ['#70a842', '#fad648', '#ffffff'],
  },
  {
    id: 'frost', name: { pl: 'Szron', en: 'Frost' }, cost: 0, color: '#c4e4f6', metalness: 0.15, roughness: 0.15,
    pattern: 'frost', scale: 0.5, particles: 'glints', biome: 'winter', swatch: ['#96c8e8', '#ecf8ff'],
  },
  {
    id: 'sandstone', name: { pl: 'Piaskowiec', en: 'Sandstone' }, cost: 0, color: '#e0ac6c', metalness: 0, roughness: 0.9,
    pattern: 'sandstone', scale: 0.45, biome: 'desert', swatch: ['#c4804e', '#ecc484', '#f2d6a0'],
  },
  {
    id: 'leafy', name: { pl: 'Liściasty', en: 'Leafy' }, cost: 0, color: '#3a8c40', metalness: 0, roughness: 0.7,
    pattern: 'leaves', scale: 0.55, biome: 'jungle', swatch: ['#184622', '#46963e', '#96ce78'],
  },
  {
    id: 'lagoon', name: { pl: 'Laguna', en: 'Lagoon' }, cost: 0, color: '#28b2be', metalness: 0.1, roughness: 0.15,
    pattern: 'lagoon', scale: 0.5, flow: [0.03, 0.05], particles: 'bubbles', biome: 'lagoon', swatch: ['#16809a', '#28b2be', '#78dcd6'],
  },
  {
    id: 'magma', name: { pl: 'Magma', en: 'Magma' }, cost: 0, color: '#2a1e1c', metalness: 0.1, roughness: 0.6,
    pattern: 'magma', scale: 0.5, emissive: '#ffffff', emissiveIntensity: 1.6, pulse: 2, light: '#ff6a1f',
    particles: 'embers', biome: 'volcano', swatch: ['#1e1818', '#ff7814', '#ffdc78'],
  },
  {
    id: 'aurora', name: { pl: 'Zorza', en: 'Aurora' }, cost: 0, color: '#0a0c22', metalness: 0.2, roughness: 0.35,
    pattern: 'aurora', scale: 0.55, emissive: '#ffffff', emissiveIntensity: 1.3, pulse: 1.5, flow: [0.02, 0],
    particles: 'sparkles', biome: 'space', swatch: ['#0a0c22', '#1edc96', '#aa5af0'],
  },
  {
    id: 'leopard', name: { pl: 'Panterka', en: 'Leopard' }, cost: 0, color: '#d9a441', metalness: 0, roughness: 0.8,
    pattern: 'leopard', scale: 0.45, secretCode: 546366055, swatch: ['#d9a441', '#2e1e14'],
  },
];

const FALLBACK: Skin = { id: 'classic', name: { pl: 'Klasyczny', en: 'Classic' }, cost: 0, color: '#d4573c', metalness: 0.05, roughness: 0.55, swatch: ['#d4573c'] };

export function skinById(id: string): Skin {
  return SKINS.find((skin) => skin.id === id) ?? FALLBACK;
}

/** Uppercase letters and digits only, Polish letters without accents: "panterka", "Pan-Terka" and "PANTERKA" match. */
export function normalizeCode(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[łŁ]/g, 'L')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

/** FNV-1a hash of the normalized code, so the codes themselves are not readable in the app. */
export function codeHash(input: string): number {
  let hash = 0x811c9dc5;
  for (const char of normalizeCode(input)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

/** The secret skin a code unlocks, or null. */
export function skinForCode(input: string): Skin | null {
  if (normalizeCode(input) === '') return null;
  const hash = codeHash(input);
  return SKINS.find((skin) => skin.secretCode !== undefined && skin.secretCode === hash) ?? null;
}

/** Skins shown on the skins screen: every regular one, secret ones only once found. */
export function visibleSkins(secretsFound: readonly string[]): Skin[] {
  return SKINS.filter((skin) => skin.secretCode === undefined || secretsFound.includes(skin.id));
}

/** Free skins, bought skins, found secret skins and earned biome skins can be worn. */
export function isSkinOwned(skin: Skin, owned: readonly string[]): boolean {
  const free = skin.cost === 0 && skin.secretCode === undefined && skin.biome === undefined;
  return free || owned.includes(skin.id);
}

/** The skin a biome awards when all its levels are done. */
export function skinForBiome(biome: BiomeId): Skin | null {
  return SKINS.find((skin) => skin.biome === biome) ?? null;
}
