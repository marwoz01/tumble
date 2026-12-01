/**
 * The reward economy, as plain data and pure functions (no storage, no React), so it is easy to test.
 * Wallet coins are earned by finishing levels and from the daily gift, and spent on skins and hints.
 */

/** First time a level is finished. */
export const FIRST_WIN_COINS = 20;
/** First time a level is finished in its minimum number of moves. */
export const PERFECT_BONUS_COINS = 15;
/** Every later win. */
export const REPLAY_COINS = 2;
export const HINT_PRICE = 60;
/** Finishing every level of a biome (on top of its skin). */
export const BIOME_COMPLETE_COINS = 150;

export interface Reward {
  readonly coins: number;
  readonly hints: number;
}

export interface WinReward extends Reward {
  readonly firstWin: boolean;
  readonly firstPerfect: boolean;
  /** The biome skin this win earned (it finished the biome's last level), or null. */
  readonly biomeSkin: string | null;
}

/** Hard levels pay more for the first win and the first perfect one. */
export const DIFFICULTY_COIN_MULTIPLIER = { normal: 1, hard: 2, superHard: 3 } as const;

/**
 * What a win pays, given what the player had achieved on that level before.
 * `multiplier` (see DIFFICULTY_COIN_MULTIPLIER) applies to the first-win and perfect coins, not to replays.
 */
export function winReward(previousBest: number | undefined, moves: number, minMoves: number, multiplier = 1): WinReward {
  const firstWin = previousBest === undefined;
  const firstPerfect = moves <= minMoves && (previousBest === undefined || previousBest > minMoves);
  const coins = (firstWin ? FIRST_WIN_COINS * multiplier : REPLAY_COINS) + (firstPerfect ? PERFECT_BONUS_COINS * multiplier : 0);
  return { coins, hints: firstPerfect ? 1 : 0, firstWin, firstPerfect, biomeSkin: null };
}

/** Daily gift: a 7-day cycle; missing a day starts again from day 1. */
export const DAILY_GIFTS: readonly Reward[] = [
  { coins: 30, hints: 0 },
  { coins: 0, hints: 1 },
  { coins: 60, hints: 0 },
  { coins: 0, hints: 2 },
  { coins: 100, hints: 0 },
  { coins: 0, hints: 3 },
  { coins: 200, hints: 3 },
];

export interface GiftProgress {
  /** Calendar day (see `dayNumber`) of the last claim, or null if never claimed. */
  readonly lastDay: number | null;
  /** Gift day (1–7) claimed on `lastDay`. */
  readonly streak: number;
}

export const NO_GIFT_PROGRESS: GiftProgress = { lastDay: null, streak: 0 };

/** Local calendar day as a whole number, so "yesterday" is simply `today - 1`. */
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

export interface GiftStatus {
  readonly available: boolean;
  /** The gift day (1–7) that can be claimed now, or that was claimed today. */
  readonly day: number;
}

export function giftStatus(progress: GiftProgress, today: number): GiftStatus {
  if (progress.lastDay === today) return { available: false, day: progress.streak };
  const continues = progress.lastDay === today - 1;
  return { available: true, day: continues ? (progress.streak % DAILY_GIFTS.length) + 1 : 1 };
}

/** Claims today's gift; null if it was already claimed today. */
export function claimGift(progress: GiftProgress, today: number): { progress: GiftProgress; reward: Reward } | null {
  const status = giftStatus(progress, today);
  if (!status.available) return null;
  const reward = DAILY_GIFTS[status.day - 1];
  if (!reward) return null;
  return { progress: { lastDay: today, streak: status.day }, reward };
}
