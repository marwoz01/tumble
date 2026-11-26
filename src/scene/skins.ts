/**
 * Block skins. Plain data (no three), so the UI can show swatches too.
 * `cost` is the number of stars (levels finished in the minimum number of moves) that unlocks it.
 * Secret skins are hidden until their code is entered; only a hash of the code is stored here.
 */
export interface Skin {
  readonly id: string;
  readonly name: string;
  readonly cost: number;
  readonly color: string;
  readonly metalness: number;
  readonly roughness: number;
  /** A painted pattern instead of a plain colour. */
  readonly pattern?: 'leopard';
  /** Hash (`codeHash`) of the code that unlocks this hidden skin. */
  readonly secretCode?: number;
}

export const SKINS: readonly Skin[] = [
  { id: 'classic', name: 'Klasyczny', cost: 0, color: '#d4573c', metalness: 0.05, roughness: 0.55 },
  { id: 'ocean', name: 'Morski', cost: 3, color: '#2f7fb5', metalness: 0.05, roughness: 0.5 },
  { id: 'mint', name: 'Miętowy', cost: 6, color: '#3fae8c', metalness: 0.05, roughness: 0.5 },
  { id: 'plum', name: 'Śliwkowy', cost: 10, color: '#7d4b9e', metalness: 0.1, roughness: 0.45 },
  { id: 'night', name: 'Nocny', cost: 15, color: '#33384a', metalness: 0.3, roughness: 0.4 },
  { id: 'snow', name: 'Śnieżny', cost: 22, color: '#f2efe8', metalness: 0, roughness: 0.7 },
  { id: 'gold', name: 'Złoty', cost: 30, color: '#e1a92a', metalness: 0.75, roughness: 0.25 },
  { id: 'rosegold', name: 'Różowe złoto', cost: 40, color: '#d99a8c', metalness: 0.75, roughness: 0.3 },
  {
    id: 'leopard',
    name: 'Panterka',
    cost: 0,
    color: '#d9a441',
    metalness: 0,
    roughness: 0.8,
    pattern: 'leopard',
    secretCode: 546366055,
  },
];

/** Uppercase letters and digits only, Polish letters without accents: "panterka", "Pan-Terka" and "PANTERKA" match. */
export function normalizeCode(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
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

const FALLBACK: Skin = { id: 'classic', name: 'Klasyczny', cost: 0, color: '#d4573c', metalness: 0.05, roughness: 0.55 };

export function skinById(id: string): Skin {
  return SKINS.find((skin) => skin.id === id) ?? FALLBACK;
}

export function isSkinUnlocked(skin: Skin, stars: number, secretsFound: readonly string[] = []): boolean {
  if (skin.secretCode !== undefined) return secretsFound.includes(skin.id);
  return stars >= skin.cost;
}
