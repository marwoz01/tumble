import type { AdsPort } from '../store/ads';

/** The web preview has no ads (the ad library is native only): the game simply goes on. */
export function startAds(): void {
  // no ads on the web
}

export const adNetwork: AdsPort = {
  showBetweenLevels: () => Promise.resolve(false),
  showPrivacyOptions: () => Promise.resolve(),
};
