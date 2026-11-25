import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Level } from '../game/types';

export interface LevelProgress {
  readonly bestMoves: number;
}

interface ProgressState {
  /** Completed levels by level id. */
  readonly completed: Readonly<Record<string, LevelProgress>>;
  readonly recordWin: (levelId: string, moves: number) => void;
  readonly reset: () => void;
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      completed: {},
      recordWin: (levelId, moves) =>
        set((state) => {
          const previous = state.completed[levelId];
          const bestMoves = previous ? Math.min(previous.bestMoves, moves) : moves;
          return { completed: { ...state.completed, [levelId]: { bestMoves } } };
        }),
      reset: () => set({ completed: {} }),
    }),
    {
      name: 'tumble-progress',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ completed: state.completed }),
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
