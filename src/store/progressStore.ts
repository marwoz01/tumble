import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Level } from '../game/types';
import { BIOME_SECTIONS, LEVELS, biomeIndexOfLevel, difficultyOfLevel, levelIndexById } from '../levels';
import { BIOMES, LEVELS_TO_UNLOCK_NEXT_BIOME, MAX_OPEN_UNFINISHED } from '../levels/biomes';
import { skinById, skinForBiome } from '../scene/skins';
import {
  BIOME_COMPLETE_COINS,
  DIFFICULTY_COIN_MULTIPLIER,
  HINT_PRICE,
  NO_GIFT_PROGRESS,
  claimGift,
  winReward,
  type GiftProgress,
  type Reward,
  type WinReward,
} from './rewards';
import { FULL_LIVES, LIVES_REFILL_PRICE, gainLives, livesAt, loseLife, type Lives } from './lives';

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
  /** How many biomes the player has seen open on the world map (newer ones get an unlock animation). */
  readonly seenBiomes: number;
  /** Lives as last changed; read them through `livesAt(lives, Date.now())` (lost ones come back with time). */
  readonly lives: Lives;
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
  /** The world map showed the biomes open so far. */
  readonly markBiomesSeen: (count: number) => void;
  /** Falling off costs a life. */
  readonly loseLife: () => void;
  /** One life for watching an ad. */
  readonly addLife: () => void;
  /** All lives back for wallet coins; false when the wallet is short or the lives are full. */
  readonly buyLives: () => boolean;
  readonly reset: () => void;
}

const INITIAL = {
  completed: {},
  hints: STARTING_HINTS,
  wallet: 0,
  skin: DEFAULT_SKIN,
  ownedSkins: [],
  gift: NO_GIFT_PROGRESS,
  seenBiomes: 1,
  lives: FULL_LIVES,
} as const;

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...INITIAL,
      recordWin: (levelId, moves, minMoves) => {
        const before = get().completed;
        const previous = before[levelId];
        const index = levelIndexById(levelId);
        const multiplier = index < 0 ? 1 : DIFFICULTY_COIN_MULTIPLIER[difficultyOfLevel(index)];
        const base = winReward(previous?.bestMoves, moves, minMoves, multiplier);
        const bestMoves = previous ? Math.min(previous.bestMoves, moves) : moves;
        const completed = { ...before, [levelId]: { bestMoves } };
        const finished = finishedBiome(levelId, before, completed);
        const skin = finished === null ? null : skinForBiome(BIOMES[finished]?.id ?? 'meadow');
        const reward: WinReward = skin
          ? { ...base, coins: base.coins + BIOME_COMPLETE_COINS, biomeSkin: skin.id }
          : base;
        set((state) => ({
          completed,
          hints: state.hints + reward.hints,
          wallet: state.wallet + reward.coins,
          ownedSkins: skin && !state.ownedSkins.includes(skin.id) ? [...state.ownedSkins, skin.id] : state.ownedSkins,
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
        // Biome skins are earned, never sold.
        if (skinById(skinId).biome !== undefined) return false;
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
      markBiomesSeen: (count) => set((state) => (count > state.seenBiomes ? { seenBiomes: count } : state)),
      loseLife: () => set((state) => ({ lives: loseLife(state.lives, Date.now()) })),
      addLife: () => set((state) => ({ lives: gainLives(state.lives, 1, Date.now()) })),
      buyLives: () => {
        const { wallet, lives } = get();
        const now = Date.now();
        if (wallet < LIVES_REFILL_PRICE || livesAt(lives, now).since === null) return false;
        set({ wallet: wallet - LIVES_REFILL_PRICE, lives: FULL_LIVES });
        return true;
      },
      reset: () => set(INITIAL),
    }),
    {
      name: 'tumble-progress',
      version: 6,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ completed, hints, wallet, skin, ownedSkins, gift, seenBiomes, lives }) => ({
        completed,
        hints,
        wallet,
        skin,
        ownedSkins,
        gift,
        seenBiomes,
        lives,
      }),
      // v1: completed; v2: + hints, skin; v3: + secrets; v4: wallet, owned skins (secrets included), daily gift;
      // v5: biomes seen open (a migrated player has seen every biome already open: no animation for them);
      // v6: lives (a migrated player starts with all of them).
      migrate: (persisted) => migrateProgress(persisted),
    },
  ),
);

/** How far the player is in one biome. */
export interface BiomeProgress {
  /** Levels of the biome completed at least once. */
  readonly completed: number;
  /** Levels of the biome finished in the minimum number of moves. */
  readonly stars: number;
  readonly total: number;
}

export function biomeProgress(
  biomeIndex: number,
  completed: Readonly<Record<string, LevelProgress>>,
): BiomeProgress {
  const indices = BIOME_SECTIONS[biomeIndex]?.levelIndices ?? [];
  const levels = indices.flatMap((index) => LEVELS[index] ?? []);
  return {
    completed: levels.filter((level) => completed[level.id] !== undefined).length,
    stars: countStars(levels, completed),
    total: levels.length,
  };
}

/** The first biome is always open; every other one opens once every level of the previous one is completed. */
export function isBiomeUnlocked(biomeIndex: number, completed: Readonly<Record<string, LevelProgress>>): boolean {
  if (biomeIndex === 0) return true;
  if (biomeIndex < 0 || biomeIndex >= BIOME_SECTIONS.length) return false;
  return biomeProgress(biomeIndex - 1, completed).completed >= LEVELS_TO_UNLOCK_NEXT_BIOME;
}

/** The biome (index into BIOMES) that winning `levelId` finishes: all its levels done now, not before; else null. */
export function finishedBiome(
  levelId: string,
  before: Readonly<Record<string, LevelProgress>>,
  after: Readonly<Record<string, LevelProgress>>,
): number | null {
  const index = levelIndexById(levelId);
  if (index < 0) return null;
  const biome = biomeIndexOfLevel(index);
  const done = (completed: Readonly<Record<string, LevelProgress>>) => {
    const progress = biomeProgress(biome, completed);
    return progress.total > 0 && progress.completed === progress.total;
  };
  return !done(before) && done(after) ? biome : null;
}

/** How many biomes are open (they open in order). */
export function openBiomeCount(completed: Readonly<Record<string, LevelProgress>>): number {
  return furthestOpenBiome(completed) + 1;
}

/** Saved progress of any older version, brought up to date. */
export function migrateProgress(persisted: unknown) {
  const old = (persisted ?? {}) as { secrets?: readonly string[] } & Partial<typeof INITIAL>;
  const { secrets, ...rest } = old;
  const completed = rest.completed ?? {};
  return {
    ...INITIAL,
    ...rest,
    ownedSkins: [...(rest.ownedSkins ?? []), ...(secrets ?? [])],
    seenBiomes: rest.seenBiomes ?? openBiomeCount(completed),
  };
}

/** The biome the player is climbing: the furthest open one. */
export function furthestOpenBiome(completed: Readonly<Record<string, LevelProgress>>): number {
  let furthest = 0;
  for (let index = 1; index < BIOME_SECTIONS.length; index++) if (isBiomeUnlocked(index, completed)) furthest = index;
  return furthest;
}

/** Levels the previous biome still needs completed before `biomeIndex` opens (0 once it is open). */
export function levelsMissingToUnlock(biomeIndex: number, completed: Readonly<Record<string, LevelProgress>>): number {
  if (isBiomeUnlocked(biomeIndex, completed)) return 0;
  return LEVELS_TO_UNLOCK_NEXT_BIOME - biomeProgress(biomeIndex - 1, completed).completed;
}

/**
 * A level can be played when its biome is open and at most MAX_OPEN_UNFINISHED - 1 levels before it
 * (in its biome) are unfinished: the levels open in order, but a hard one can be skipped.
 */
export function isLevelOpen(levelIndex: number, completed: Readonly<Record<string, LevelProgress>>): boolean {
  const biomeIndex = biomeIndexOfLevel(levelIndex);
  if (!isBiomeUnlocked(biomeIndex, completed)) return false;
  const indices = BIOME_SECTIONS[biomeIndex]?.levelIndices ?? [];
  const position = indices.indexOf(levelIndex);
  if (position < 0) return false;
  const unfinishedBefore = indices
    .slice(0, position)
    .filter((index) => {
      const level = LEVELS[index];
      return level !== undefined && completed[level.id] === undefined;
    }).length;
  return unfinishedBefore < MAX_OPEN_UNFINISHED;
}

/** One star per level finished in the minimum number of moves. */
export function countStars(levels: readonly Level[], completed: Readonly<Record<string, LevelProgress>>): number {
  return levels.filter((level) => {
    const progress = completed[level.id];
    return progress !== undefined && progress.bestMoves <= level.minMoves;
  }).length;
}
