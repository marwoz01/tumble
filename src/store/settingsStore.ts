import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface SettingsState {
  readonly sound: boolean;
  readonly music: boolean;
  readonly haptics: boolean;
  readonly toggle: (key: 'sound' | 'music' | 'haptics') => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      sound: true,
      music: true,
      haptics: true,
      toggle: (key) => set((state) => ({ [key]: !state[key] })),
    }),
    {
      name: 'tumble-settings',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ sound, music, haptics }) => ({ sound, music, haptics }),
    },
  ),
);
