import {
  AD_FREE_LEVELS,
  MIN_MS_BETWEEN_ADS,
  WINS_BETWEEN_ADS,
  adDue,
  adShown,
  countWinForAds,
  startAdPacing,
} from '../adPacing';

const START = 1_000_000;

function afterWins(count: number) {
  let pacing = startAdPacing(START);
  for (let i = 0; i < count; i++) pacing = countWinForAds(pacing);
  return pacing;
}

describe('ad pacing', () => {
  const later = START + MIN_MS_BETWEEN_ADS;

  it('an app start is ad-free until enough wins and enough time', () => {
    expect(adDue(afterWins(WINS_BETWEEN_ADS - 1), AD_FREE_LEVELS, later)).toBe(false);
    expect(adDue(afterWins(WINS_BETWEEN_ADS), AD_FREE_LEVELS, later - 1)).toBe(false);
    expect(adDue(afterWins(WINS_BETWEEN_ADS), AD_FREE_LEVELS, later)).toBe(true);
  });

  it('the first biome is always ad-free', () => {
    expect(adDue(afterWins(50), AD_FREE_LEVELS - 1, later * 2)).toBe(false);
  });

  it('after an ad the count starts again', () => {
    const shownAt = later + 5000;
    let pacing = adShown(shownAt);
    expect(pacing).toEqual({ wins: 0, since: shownAt });
    for (let i = 0; i < WINS_BETWEEN_ADS; i++) pacing = countWinForAds(pacing);
    expect(adDue(pacing, AD_FREE_LEVELS, shownAt + MIN_MS_BETWEEN_ADS - 1)).toBe(false);
    expect(adDue(pacing, AD_FREE_LEVELS, shownAt + MIN_MS_BETWEEN_ADS)).toBe(true);
  });

  it('a clock turned back never brings an ad sooner', () => {
    expect(adDue(afterWins(WINS_BETWEEN_ADS), AD_FREE_LEVELS, START - MIN_MS_BETWEEN_ADS)).toBe(false);
  });
});
