/**
 * Block skins. Plain data (no three), so the UI can show swatches too.
 * `cost` is the number of stars (levels finished in the minimum number of moves) that unlocks it.
 */
export interface Skin {
  readonly id: string;
  readonly name: string;
  readonly cost: number;
  readonly color: string;
  readonly metalness: number;
  readonly roughness: number;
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
];

const FALLBACK: Skin = { id: 'classic', name: 'Klasyczny', cost: 0, color: '#d4573c', metalness: 0.05, roughness: 0.55 };

export function skinById(id: string): Skin {
  return SKINS.find((skin) => skin.id === id) ?? FALLBACK;
}

export function isSkinUnlocked(skin: Skin, stars: number): boolean {
  return stars >= skin.cost;
}
