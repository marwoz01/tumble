import { getLocales } from 'expo-localization';
import { Platform } from 'react-native';

/** Languages the game is translated into. Anything else falls back to English. */
export type Language = 'pl' | 'en';

/** A piece of text in every supported language (level packs, skins). */
export type Localized = Readonly<Record<Language, string>>;

function isLanguage(code: string | null | undefined): code is Language {
  return code === 'pl' || code === 'en';
}

/**
 * The device language, read once at startup (iOS restarts the app when it changes).
 * Web preview: `?lang=en` overrides it (store screenshots, tests).
 */
function detectLanguage(): Language {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const forced = new URLSearchParams(window.location.search).get('lang');
    if (isLanguage(forced)) return forced;
  }
  try {
    for (const locale of getLocales()) {
      if (isLanguage(locale.languageCode)) return locale.languageCode;
    }
  } catch {
    // no locale info: fall back below
  }
  return 'en';
}

export const LANGUAGE: Language = detectLanguage();

export function localize(text: Localized): string {
  return text[LANGUAGE];
}
