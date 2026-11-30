import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initAudio } from './src/audio/audio';
import { setFeedback } from './src/store/feedback';
import { useGameStore } from './src/store/gameStore';
import { ErrorBoundary } from './src/ui/ErrorBoundary';
import { GameScreen } from './src/ui/GameScreen';
import { hapticFeedback } from './src/ui/haptics';
import { HomeScreen } from './src/ui/HomeScreen';
import { LevelSelectScreen } from './src/ui/LevelSelectScreen';
import { SkinsScreen } from './src/ui/SkinsScreen';
import { UI } from './src/ui/theme';
import { applyWebDebugParams } from './src/ui/webDebug';
import { BiomeMapScreen } from './src/ui/BiomeMapScreen';

setFeedback(hapticFeedback);
initAudio();
applyWebDebugParams();

export default function App() {
  const screen = useGameStore((s) => s.screen);

  // Android back button: one step back (level → biome → world → home); on the home screen it leaves the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => useGameStore.getState().goBack());
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ErrorBoundary onReset={() => useGameStore.getState().showHome()}>
          {screen === 'game' ? (
            <GameScreen />
          ) : screen === 'skins' ? (
            <SkinsScreen />
          ) : screen === 'levels' ? (
            <LevelSelectScreen />
          ) : screen === 'biomes' ? (
            <BiomeMapScreen />
          ) : (
            <HomeScreen />
          )}
        </ErrorBoundary>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: UI.background },
});
