/**
 * Lives, as plain data and pure functions (no storage, no clock of their own), so they are easy to test.
 * Falling off the board costs a life. A lost life comes back by itself after a while, one at a time,
 * up to the maximum; when none are left, the player waits, watches an ad for one, or buys a full refill.
 */

export const MAX_LIVES = 5;
/** Time for one lost life to come back. */
export const LIFE_REFILL_MS = 30 * 60 * 1000;
/** Wallet coins for a full set of lives. */
export const LIVES_REFILL_PRICE = 100;

export interface Lives {
  readonly count: number;
  /** When the life being refilled started refilling (ms since epoch); null while all lives are there. */
  readonly since: number | null;
}

export const FULL_LIVES: Lives = { count: MAX_LIVES, since: null };

/** Lives as they are at `now`: the ones refilled since the last change added. */
export function livesAt(lives: Lives, now: number): Lives {
  if (lives.count >= MAX_LIVES) return FULL_LIVES;
  // A clock turned back must not stall the refill forever: count from now instead.
  const since = lives.since === null || lives.since > now ? now : lives.since;
  const refilled = Math.floor((now - since) / LIFE_REFILL_MS);
  const count = Math.min(MAX_LIVES, Math.max(0, lives.count) + refilled);
  return count >= MAX_LIVES ? FULL_LIVES : { count, since: since + refilled * LIFE_REFILL_MS };
}

/** One life less (none below zero); the refill clock starts when the first one is lost. */
export function loseLife(lives: Lives, now: number): Lives {
  const current = livesAt(lives, now);
  if (current.count <= 0) return current;
  return { count: current.count - 1, since: current.since ?? now };
}

/** `amount` lives more, never above the maximum. */
export function gainLives(lives: Lives, amount: number, now: number): Lives {
  const current = livesAt(lives, now);
  const count = Math.min(MAX_LIVES, current.count + amount);
  return count >= MAX_LIVES ? FULL_LIVES : { count, since: current.since ?? now };
}

/** Milliseconds until the next life comes back; null when all lives are there. */
export function msToNextLife(lives: Lives, now: number): number | null {
  const current = livesAt(lives, now);
  if (current.since === null) return null;
  return Math.max(0, current.since + LIFE_REFILL_MS - now);
}

/** "mm:ss" (or "h:mm:ss") for a countdown. */
export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${two(minutes)}:${two(seconds)}`;
}
