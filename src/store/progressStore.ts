import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Level } from '../game/types';

export interface LevelProgress {
  readonly bestMoves: number;
}

/** Hints a new player starts with. */
export const STARTING_HINTS = 3;
export const DEFAULT_SKIN = 'classic';

interface ProgressState {
  /** Completed levels by level id. */
  readonly completed: Readonly<Record<string, LevelProgress>>;
  readonly hints: number;
  readonly skin: string;
  /** Secret skins unlocked with a code. */
  readonly secrets: readonly string[];
  /**
   * Records a completed level. The first perfect run (minimum moves) of a level earns a hint.
   * Returns whether a hint was earned.
   */
  readonly recordWin: (levelId: string, moves: number, minMoves: number) => boolean;
  /** Takes one hint; false when none are left. */
  readonly spendHint: () => boolean;
  readonly setSkin: (skin: string) => void;
  readonly unlockSecret: (skinId: string) => void;
  readonly reset: () => void;
}

const isPerfect = (progress: LevelProgress | undefined, minMoves: number) =>
  progress !== undefined && progress.bestMoves <= minMoves;

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      completed: {},
      hints: STARTING_HINTS,
      skin: DEFAULT_SKIN,
      secrets: [],
      recordWin: (levelId, moves, minMoves) => {
        const previous = get().completed[levelId];
        const bestMoves = previous ? Math.min(previous.bestMoves, moves) : moves;
        const earned = !isPerfect(previous, minMoves) && bestMoves <= minMoves;
        set((state) => ({
          completed: { ...state.completed, [levelId]: { bestMoves } },
          hints: state.hints + (earned ? 1 : 0),
        }));
        return earned;
      },
      spendHint: () => {
        if (get().hints <= 0) return false;
        set((state) => ({ hints: state.hints - 1 }));
        return true;
      },
      setSkin: (skin) => set({ skin }),
      unlockSecret: (skinId) =>
        set((state) => (state.secrets.includes(skinId) ? state : { secrets: [...state.secrets, skinId] })),
      reset: () => set({ completed: {}, hints: STARTING_HINTS, skin: DEFAULT_SKIN, secrets: [] }),
    }),
    {
      name: 'tumble-progress',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ completed: state.completed, hints: state.hints, skin: state.skin, secrets: state.secrets }),
      // v1 stored only `completed`; v2 added hints and skin; v3 added secrets.
      migrate: (persisted) => ({ hints: STARTING_HINTS, skin: DEFAULT_SKIN, secrets: [], ...(persisted as object) }),
    },
  ),
);

/** The first level is always open; every other one opens once the previous one is completed. */
export function isUnlocked(
  levels: readonly Level[],
  completed: Readonly<Record<string, LevelProgress>>,
  index: number,
): boolean {
  if (index === 0) return true;
  const previous = levels[index - 1];
  return previous !== undefined && completed[previous.id] !== undefined;
}

/** One star per level finished in the minimum number of moves. Stars unlock skins. */
export function countStars(levels: readonly Level[], completed: Readonly<Record<string, LevelProgress>>): number {
  return levels.filter((level) => isPerfect(completed[level.id], level.minMoves)).length;
}
