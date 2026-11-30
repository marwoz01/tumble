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

/** A new biome opens once this many levels of the previous one are completed. */
export const LEVELS_TO_UNLOCK_NEXT_BIOME = 7;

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
    levelIds: ['l11', 'l61', 'l12', 'l62', 'l63', 'l64', 'l65', 'l66', 'l67', 'l68'],
  },
  {
    id: 'desert',
    name: { pl: 'Pustynia', en: 'Desert' },
    mechanic: 'coin',
    levelIds: ['l13', 'l69', 'l70', 'l14', 'l71', 'l72', 'l17', 'l18', 'l19', 'l20'],
  },
  {
    id: 'jungle',
    name: { pl: 'Dżungla', en: 'Jungle' },
    mechanic: 'switch',
    levelIds: ['l73', 'l37', 'l38', 'l39', 'l15', 'l16', 'l74', 'l75', 'l76', 'l48'],
  },
  {
    id: 'lagoon',
    name: { pl: 'Laguna', en: 'Lagoon' },
    mechanic: 'platform',
    levelIds: ['l53', 'l77', 'l54', 'l55', 'l40', 'l41', 'l59', 'l78', 'l60', 'l79'],
  },
  {
    id: 'volcano',
    name: { pl: 'Wulkan', en: 'Volcano' },
    mechanic: 'rhythm',
    levelIds: ['l80', 'l29', 'l30', 'l31', 'l56', 'l57', 'l46', 'l81', 'l82', 'l50'],
  },
  {
    id: 'space',
    name: { pl: 'Kosmos', en: 'Space' },
    mechanic: 'teleport',
    levelIds: ['l21', 'l83', 'l22', 'l23', 'l32', 'l33', 'l45', 'l47', 'l49', 'l52'],
  },
];
