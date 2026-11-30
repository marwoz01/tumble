import { parseLevelOrThrow } from '../game/parser';
import type { Level } from '../game/types';
import type { Localized } from '../i18n/language';
import { LEVEL_PACKS, LEVEL_SOURCES } from './levels';

/** Every level in play order, across packs. */
export const LEVELS: readonly Level[] = LEVEL_SOURCES.map(parseLevelOrThrow);

export interface PackSection {
  readonly id: string;
  readonly name: Localized;
  /** Indices into LEVELS. */
  readonly levelIndices: readonly number[];
}

export const PACK_SECTIONS: readonly PackSection[] = (() => {
  let next = 0;
  return LEVEL_PACKS.map((pack) => {
    const levelIndices = pack.levels.map(() => next++);
    return { id: pack.id, name: pack.name, levelIndices };
  });
})();

export function levelIndexById(id: string): number {
  return LEVELS.findIndex((level) => level.id === id);
}
