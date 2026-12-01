import {
  FULL_LIVES,
  LIFE_REFILL_MS,
  MAX_LIVES,
  formatCountdown,
  gainLives,
  livesAt,
  loseLife,
  msToNextLife,
  type Lives,
} from '../lives';

const T0 = 1_000_000_000;

describe('lives', () => {
  it('a new player has all lives, with nothing refilling', () => {
    expect(FULL_LIVES).toEqual({ count: MAX_LIVES, since: null });
    expect(msToNextLife(FULL_LIVES, T0)).toBeNull();
  });

  it('losing a life starts the refill clock; it comes back after the refill time', () => {
    const lost = loseLife(FULL_LIVES, T0);
    expect(lost).toEqual({ count: MAX_LIVES - 1, since: T0 });
    expect(msToNextLife(lost, T0 + 1000)).toBe(LIFE_REFILL_MS - 1000);
    expect(livesAt(lost, T0 + LIFE_REFILL_MS - 1).count).toBe(MAX_LIVES - 1);
    expect(livesAt(lost, T0 + LIFE_REFILL_MS)).toEqual(FULL_LIVES);
  });

  it('lives come back one at a time, and a later loss does not restart the clock', () => {
    let lives: Lives = FULL_LIVES;
    for (let i = 0; i < MAX_LIVES; i++) lives = loseLife(lives, T0 + i * 1000);
    expect(lives).toEqual({ count: 0, since: T0 });
    const later = T0 + 2 * LIFE_REFILL_MS + 5000;
    expect(livesAt(lives, later)).toEqual({ count: 2, since: T0 + 2 * LIFE_REFILL_MS });
    expect(msToNextLife(lives, later)).toBe(LIFE_REFILL_MS - 5000);
    expect(livesAt(lives, T0 + 10 * LIFE_REFILL_MS)).toEqual(FULL_LIVES);
  });

  it('never goes below zero', () => {
    const none: Lives = { count: 0, since: T0 };
    expect(loseLife(none, T0 + 10)).toEqual(none);
  });

  it('gaining lives never goes above the maximum, and full lives stop the clock', () => {
    const none: Lives = { count: 0, since: T0 };
    expect(gainLives(none, 1, T0 + 10)).toEqual({ count: 1, since: T0 });
    expect(gainLives(none, 99, T0 + 10)).toEqual(FULL_LIVES);
  });

  it('a clock turned back does not stall the refill', () => {
    const ahead: Lives = { count: 2, since: T0 + 60 * LIFE_REFILL_MS };
    expect(livesAt(ahead, T0)).toEqual({ count: 2, since: T0 });
    expect(livesAt(livesAt(ahead, T0), T0 + LIFE_REFILL_MS).count).toBe(3);
  });

  it('formats countdowns', () => {
    expect(formatCountdown(LIFE_REFILL_MS)).toBe('30:00');
    expect(formatCountdown(61_000)).toBe('01:01');
    expect(formatCountdown(500)).toBe('00:01');
    expect(formatCountdown(3_600_000 + 5000)).toBe('1:00:05');
  });
});
