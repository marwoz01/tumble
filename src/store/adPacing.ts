/**
 * When an ad may come between levels, as plain data and pure functions (no storage, no React), so it is easy to test.
 *
 * An ad only ever comes after a win, when the player taps "Next", and only when all of these hold:
 * - the player has finished AD_FREE_LEVELS levels (the whole first biome): learning the game is never interrupted;
 * - WINS_BETWEEN_ADS wins since the last ad (or since the app started);
 * - MIN_MS_BETWEEN_ADS since the last ad (or since the app started), so quick levels do not bring ads sooner.
 * The pacing is not saved: every app start begins ad-free.
 */

export const AD_FREE_LEVELS = 10;
export const WINS_BETWEEN_ADS = 3;
export const MIN_MS_BETWEEN_ADS = 4 * 60_000;

export interface AdPacing {
  /** Wins since the last ad, or since the app started. */
  readonly wins: number;
  /** When the last ad closed, or when the app started. */
  readonly since: number;
}

export function startAdPacing(now: number): AdPacing {
  return { wins: 0, since: now };
}

export function countWinForAds(pacing: AdPacing): AdPacing {
  return { ...pacing, wins: pacing.wins + 1 };
}

/** Whether "Next" may show an ad now; `finishedLevels` counts the levels finished at least once. */
export function adDue(pacing: AdPacing, finishedLevels: number, now: number): boolean {
  return finishedLevels >= AD_FREE_LEVELS && pacing.wins >= WINS_BETWEEN_ADS && now - pacing.since >= MIN_MS_BETWEEN_ADS;
}

/** An ad was shown and closed: the count starts again. */
export function adShown(now: number): AdPacing {
  return startAdPacing(now);
}
