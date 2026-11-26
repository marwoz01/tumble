/**
 * Switches for testing on a device. Only active in development (Expo Go / dev builds):
 * release builds and the web export used by the Playwright tests behave like the real game.
 */

/** TEMPORARY: every level can be opened without finishing the previous one. Remove before release. */
export const UNLOCK_ALL_LEVELS = __DEV__;
