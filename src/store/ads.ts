import { create } from 'zustand';

/**
 * Side-effect port for ads. The store calls it; the app plugs in the ad network at startup (`src/ads/adNetwork.ts`),
 * tests and the web preview keep the no-op.
 */
export interface AdsPort {
  /** Shows an ad between levels when one is ready; resolves once it is closed: true if an ad was shown. */
  readonly showBetweenLevels: () => Promise<boolean>;
  /** Opens the ad network's privacy choices (where the law asks for them, e.g. the EU). */
  readonly showPrivacyOptions: () => Promise<void>;
}

const none: AdsPort = {
  showBetweenLevels: () => Promise.resolve(false),
  showPrivacyOptions: () => Promise.resolve(),
};

let current: AdsPort = none;

export function setAds(port: AdsPort): void {
  current = port;
}

export function ads(): AdsPort {
  return current;
}

interface AdsState {
  /** The settings must offer a way back to the ad privacy choices (set by the ad network after the consent check). */
  readonly privacyOptions: boolean;
}

export const useAdsStore = create<AdsState>()(() => ({ privacyOptions: false }));
