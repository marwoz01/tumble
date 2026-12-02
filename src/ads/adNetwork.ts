import { Platform, StatusBar } from 'react-native';
import type * as GoogleMobileAds from 'react-native-google-mobile-ads';

import { setMusicHeld } from '../audio/audio';
import { useAdsStore, type AdsPort } from '../store/ads';

/**
 * Google AdMob: full-screen ads between levels (when, is decided by `src/store/adPacing.ts`).
 *
 * Development builds always use Google's test ads. Release builds show ads only once our own ad units are filled in
 * below (from the AdMob console); until then they show none. The app IDs live in app.json
 * (`react-native-google-mobile-ads` plugin) and must be ours before release, too.
 */
const RELEASE_INTERSTITIAL: { readonly android: string | null; readonly ios: string | null } = {
  android: null,
  ios: null,
};

/** After a failed load, try again after this long, doubling up to the maximum. */
const RETRY_FIRST_MS = 30_000;
const RETRY_MAX_MS = 5 * 60_000;

type Library = typeof GoogleMobileAds;
type InterstitialAd = ReturnType<Library['InterstitialAd']['createForAdRequest']>;

/**
 * The native module is loaded lazily: a build without it (Expo Go, a development build made before the library was
 * added) simply has no ads instead of crashing on start.
 */
function loadLibrary(): Library | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-google-mobile-ads') as Library;
  } catch {
    return null;
  }
}

let lib: Library | null = null;
let started = false;
let initialized = false;
let interstitial: InterstitialAd | null = null;
let loaded = false;
let retryMs = RETRY_FIRST_MS;
/** Resolves the promise of the ad on screen once it closes (true) or fails to show (false). */
let whenDone: ((shown: boolean) => void) | null = null;

function unitId(library: Library): string | null {
  if (__DEV__) return library.TestIds.INTERSTITIAL;
  return Platform.OS === 'ios' ? RELEASE_INTERSTITIAL.ios : RELEASE_INTERSTITIAL.android;
}

function finish(shown: boolean): void {
  setMusicHeld(false);
  if (Platform.OS === 'ios') StatusBar.setHidden(false);
  const done = whenDone;
  whenDone = null;
  done?.(shown);
}

function prepareInterstitial(library: Library, id: string): void {
  const ad = library.InterstitialAd.createForAdRequest(id);
  const { AdEventType } = library;
  ad.addAdEventListener(AdEventType.LOADED, () => {
    loaded = true;
    retryMs = RETRY_FIRST_MS;
  });
  ad.addAdEventListener(AdEventType.ERROR, () => {
    loaded = false;
    finish(false);
    // No fill or no network: try again later, less and less often.
    setTimeout(() => ad.load(), retryMs);
    retryMs = Math.min(RETRY_MAX_MS, retryMs * 2);
  });
  ad.addAdEventListener(AdEventType.OPENED, () => {
    setMusicHeld(true);
    // Keeps the ad's close button clear of the status bar on iPhones.
    if (Platform.OS === 'ios') StatusBar.setHidden(true);
  });
  ad.addAdEventListener(AdEventType.CLOSED, () => {
    loaded = false;
    finish(true);
    ad.load();
  });
  interstitial = ad;
  ad.load();
}

/** Starts the SDK once the consent check allows ads; safe to call again after the privacy choices change. */
async function startNetwork(library: Library): Promise<void> {
  const info = await library.AdsConsent.getConsentInfo();
  useAdsStore.setState({
    privacyOptions: info.privacyOptionsRequirementStatus === library.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
  });
  const id = unitId(library);
  if (!info.canRequestAds || initialized || id === null) return;
  initialized = true;
  // A family game: only ads suitable for general audiences with parental guidance.
  await library.default().setRequestConfiguration({ maxAdContentRating: library.MaxAdContentRating.PG });
  await library.default().initialize();
  prepareInterstitial(library, id);
}

/**
 * Asks for consent where the law requires it (Google's consent form, e.g. in the EU), then starts the ads.
 * Called at app start once the player has reached the levels that can have ads, so new players see no consent form.
 */
export function startAds(): void {
  if (started) return;
  started = true;
  lib = loadLibrary();
  const library = lib;
  // No library in this build, or a release build without our ad units yet: no consent form, no ads.
  if (!library || unitId(library) === null) return;
  void (async () => {
    try {
      await library.AdsConsent.gatherConsent();
    } catch {
      // The form could not be shown (e.g. offline): go on with the consent given earlier, if any.
    }
    try {
      await startNetwork(library);
    } catch {
      // never let ads break the game
    }
  })();
}

export const adNetwork: AdsPort = {
  showBetweenLevels: () => {
    const ad = interstitial;
    if (!ad || !loaded || whenDone) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      whenDone = resolve;
      try {
        ad.show().catch(() => finish(false));
      } catch {
        finish(false);
      }
    });
  },
  showPrivacyOptions: async () => {
    const library = lib;
    if (!library) return;
    try {
      await library.AdsConsent.showPrivacyOptionsForm();
      await startNetwork(library);
    } catch {
      // never let ads break the game
    }
  },
};
