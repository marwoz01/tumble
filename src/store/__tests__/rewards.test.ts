import {
  DAILY_GIFTS,
  FIRST_WIN_COINS,
  NO_GIFT_PROGRESS,
  PERFECT_BONUS_COINS,
  REPLAY_COINS,
  claimGift,
  dayNumber,
  giftStatus,
  winReward,
  type GiftProgress,
} from '../rewards';

describe('winReward', () => {
  it('pays for the first win, more for a perfect one, and a little for replays', () => {
    expect(winReward(undefined, 10, 10)).toMatchObject({ coins: FIRST_WIN_COINS + PERFECT_BONUS_COINS, hints: 1 });
    expect(winReward(undefined, 12, 10)).toMatchObject({ coins: FIRST_WIN_COINS, hints: 0 });
    expect(winReward(12, 10, 10)).toMatchObject({ coins: REPLAY_COINS + PERFECT_BONUS_COINS, hints: 1 });
    expect(winReward(10, 10, 10)).toMatchObject({ coins: REPLAY_COINS, hints: 0 });
  });
});

describe('daily gift', () => {
  const claimDays = (days: readonly number[]) => {
    let progress: GiftProgress = NO_GIFT_PROGRESS;
    const rewards = days.map((day) => {
      const claimed = claimGift(progress, day);
      if (claimed) progress = claimed.progress;
      return claimed?.reward ?? null;
    });
    return { progress, rewards };
  };

  it('starts at day 1 and moves on with every consecutive day', () => {
    const { rewards } = claimDays([100, 101, 102]);
    expect(rewards).toEqual([DAILY_GIFTS[0], DAILY_GIFTS[1], DAILY_GIFTS[2]]);
  });

  it('can be claimed only once a day', () => {
    const { progress, rewards } = claimDays([100, 100]);
    expect(rewards[1]).toBeNull();
    expect(giftStatus(progress, 100)).toEqual({ available: false, day: 1 });
  });

  it('a missed day starts the cycle again', () => {
    const { progress } = claimDays([100, 101, 102]);
    expect(giftStatus(progress, 104)).toEqual({ available: true, day: 1 });
  });

  it('after day 7 the cycle wraps around', () => {
    const days = Array.from({ length: 8 }, (_, i) => 200 + i);
    const { rewards } = claimDays(days);
    expect(rewards[6]).toEqual(DAILY_GIFTS[6]);
    expect(rewards[7]).toEqual(DAILY_GIFTS[0]);
  });

  it('counts calendar days, across months and years', () => {
    expect(dayNumber(new Date(2026, 0, 1)) - dayNumber(new Date(2025, 11, 31))).toBe(1);
    expect(dayNumber(new Date(2026, 2, 1, 0, 5)) - dayNumber(new Date(2026, 1, 28, 23, 55))).toBe(1);
    expect(dayNumber(new Date(2026, 5, 10, 1))).toBe(dayNumber(new Date(2026, 5, 10, 23)));
  });
});
