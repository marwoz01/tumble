import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import type { FeedbackPort } from '../store/feedback';
import { useSettingsStore } from '../store/settingsStore';

const ignore = () => undefined;

/** Fire-and-forget: haptics may be unavailable or switched off, and that must never break the game. */
export const hapticFeedback: FeedbackPort = {
  roll: () => {
    if (Platform.OS === 'web' || !useSettingsStore.getState().haptics) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
  },
  win: () => {
    if (Platform.OS === 'web' || !useSettingsStore.getState().haptics) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
  },
};
