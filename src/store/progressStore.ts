import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Level } from '../game/types';
import { HINT_PRICE, NO_GIFT_PROGRESS, claimGift, winReward, type GiftProgress, type Reward, type WinReward } from './rewards';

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
  /** Wallet coins (not the coins lying on the boards). */
  readonly wallet: number;
  readonly skin: string;
  /** Skins bought or found with a secret code. */
  readonly ownedSkins: readonly string[];
  readonly gift: GiftProgress;
  /** Records a completed level and pays its reward. */
  readonly recordWin: (levelId: string, moves: number, minMoves: number) => WinReward;
  /** Takes one hint; false when none are left. */
  readonly spendHint: () => boolean;
  /** Buys one hint with wallet coins; false when the wallet is short. */
  readonly buyHint: () => boolean;
  /** Buys a skin; false when the wallet is short. */
  readonly buySkin: (skinId: string, cost: number) => boolean;
  readonly setSkin: (skin: string) => void;
  readonly unlockSecret: (skinId: string) => void;
  /** Claims today's daily gift (`today` from `dayNumber`); null if already claimed. */
  readonly claimDailyGift: (today: number) => Reward | null;
  readonly reset: () => void;
}

const INITIAL = {
  completed: {},
  hints: STARTING_HINTS,
  wallet: 0,
  skin: DEFAULT_SKIN,
  ownedSkins: [],
  gift: NO_GIFT_PROGRESS,
} as const;

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...INITIAL,
      recordWin: (levelId, moves, minMoves) => {
        const previous = get().completed[levelId];
        const reward = winReward(previous?.bestMoves, moves, minMoves);
        const bestMoves = previous ? Math.min(previous.bestMoves, moves) : moves;
        set((state) => ({
          completed: { ...state.completed, [levelId]: { bestMoves } },
          hints: state.hints + reward.hints,
          wallet: state.wallet + reward.coins,
        }));
        return reward;
      },
      spendHint: () => {
        if (get().hints <= 0) return false;
        set((state) => ({ hints: state.hints - 1 }));
        return true;
      },
      buyHint: () => {
        if (get().wallet < HINT_PRICE) return false;
        set((state) => ({ wallet: state.wallet - HINT_PRICE, hints: state.hints + 1 }));
        return true;
      },
      buySkin: (skinId, cost) => {
        const { wallet, ownedSkins } = get();
        if (ownedSkins.includes(skinId)) return true;
        if (wallet < cost) return false;
        set({ wallet: wallet - cost, ownedSkins: [...ownedSkins, skinId], skin: skinId });
        return true;
      },
      setSkin: (skin) => set({ skin }),
      unlockSecret: (skinId) =>
        set((state) => (state.ownedSkins.includes(skinId) ? state : { ownedSkins: [...state.ownedSkins, skinId] })),
      claimDailyGift: (today) => {
        const claimed = claimGift(get().gift, today);
        if (!claimed) return null;
        set((state) => ({
          gift: claimed.progress,
          wallet: state.wallet + claimed.reward.coins,
          hints: state.hints + claimed.reward.hints,
        }));
        return claimed.reward;
      },
      reset: () => set(INITIAL),
    }),
    {
      name: 'tumble-progress',
      version: 4,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ completed, hints, wallet, skin, ownedSkins, gift }) => ({ completed, hints, wallet, skin, ownedSkins, gift }),
      // v1: completed; v2: + hints, skin; v3: + secrets; v4: wallet, owned skins (secrets included), daily gift.
      migrate: (persisted) => {
        const old = (persisted ?? {}) as { secrets?: readonly string[] } & Partial<typeof INITIAL>;
        const { secrets, ...rest } = old;
        return { ...INITIAL, ...rest, ownedSkins: [...(rest.ownedSkins ?? []), ...(secrets ?? [])] };
      },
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

/** One star per level finished in the minimum number of moves. */
export function countStars(levels: readonly Level[], completed: Readonly<Record<string, LevelProgress>>): number {
  return levels.filter((level) => {
    const progress = completed[level.id];
    return progress !== undefined && progress.bestMoves <= level.minMoves;
  }).length;
}
