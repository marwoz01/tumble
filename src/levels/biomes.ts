import type { Localized } from '../i18n/language';
import type { Mechanic } from './mechanics';

export type BiomeId = 'meadow' | 'winter' | 'desert' | 'jungle' | 'lagoon' | 'volcano' | 'space';

/**
 * What a level does for the player within its biome:
 * intro – teaches the biome's mechanic without text (short);
 * solo – the new mechanic alone, harder;
 * breather – a rest with older mechanics, the new one left out;
 * combo – the new mechanic together with older ones;
 * finale – the hardest level of the biome.
 */
export type LevelRole = 'intro' | 'solo' | 'breather' | 'combo' | 'finale';

/** Every biome has ten levels in this order of roles. */
export const ROLE_PATTERN: readonly LevelRole[] = [
  'intro', 'intro', 'solo', 'solo', 'breather', 'breather', 'combo', 'combo', 'combo', 'finale',
];

export interface Biome {
  readonly id: BiomeId;
  readonly name: Localized;
  /** The mechanic this biome introduces; null for the first one (only the basics). */
  readonly mechanic: Mechanic | null;
  /** Level ids in play order; the role of each one is ROLE_PATTERN at the same position. */
  readonly levelIds: readonly string[];
}

/** A new biome opens once every level of the previous one is completed. */
export const LEVELS_TO_UNLOCK_NEXT_BIOME = ROLE_PATTERN.length;

/**
 * How hard a level is announced to be: hard levels are marked on the map, warned about when they open and pay
 * more coins; the super hard one is the finale of a biome.
 */
export type LevelDifficulty = 'normal' | 'hard' | 'superHard';

/** Difficulty by position in a biome: a spike after the solos, another in the combos, the finale at the top. */
export const DIFFICULTY_PATTERN: readonly LevelDifficulty[] = [
  'normal', 'normal', 'normal', 'hard', 'normal', 'normal', 'normal', 'hard', 'normal', 'superHard',
];

/** The first biome teaches the game: only its finale is marked, as hard. */
export function levelDifficulty(biomeIndex: number, position: number): LevelDifficulty {
  if (biomeIndex === 0) return position === ROLE_PATTERN.length - 1 ? 'hard' : 'normal';
  return DIFFICULTY_PATTERN[position] ?? 'normal';
}

/** At most this many unfinished levels are open at once within a biome, so one hard level can be skipped. */
export const MAX_OPEN_UNFINISHED = 3;

export const BIOMES: readonly Biome[] = [
  {
    id: 'meadow',
    name: { pl: 'Łąka', en: 'Meadow' },
    mechanic: null,
    levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  },
  {
    id: 'winter',
    name: { pl: 'Zima', en: 'Winter' },
    mechanic: 'crumble',
    levelIds: ['l11', 'l61', 'l12', 'l62', 'l63', 'l64', 'l84', 'l85', 'l86', 'l87'],
  },
  {
    id: 'desert',
    name: { pl: 'Pustynia', en: 'Desert' },
    mechanic: 'coin',
    levelIds: ['l13', 'l69', 'l70', 'l14', 'l71', 'l72', 'l88', 'l89', 'l90', 'l91'],
  },
  {
    id: 'jungle',
    name: { pl: 'Dżungla', en: 'Jungle' },
    mechanic: 'switch',
    levelIds: ['l73', 'l37', 'l38', 'l39', 'l15', 'l16', 'l92', 'l93', 'l94', 'l95'],
  },
  {
    id: 'lagoon',
    name: { pl: 'Laguna', en: 'Lagoon' },
    mechanic: 'platform',
    levelIds: ['l53', 'l77', 'l54', 'l55', 'l40', 'l41', 'l96', 'l97', 'l98', 'l99'],
  },
  {
    id: 'volcano',
    name: { pl: 'Wulkan', en: 'Volcano' },
    mechanic: 'rhythm',
    levelIds: ['l80', 'l29', 'l30', 'l31', 'l56', 'l57', 'l100', 'l101', 'l102', 'l103'],
  },
  {
    id: 'space',
    name: { pl: 'Kosmos', en: 'Space' },
    mechanic: 'teleport',
    levelIds: ['l21', 'l83', 'l22', 'l23', 'l32', 'l33', 'l104', 'l105', 'l106', 'l107'],
  },
];
