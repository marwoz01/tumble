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

setFeedback(hapticFeedback);
initAudio();
applyWebDebugParams();

export default function App() {
  const screen = useGameStore((s) => s.screen);

  // Android back button: from a level go back to the list instead of closing the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const { screen: current, showLevels: toLevels, showHome } = useGameStore.getState();
      if (current === 'home') return false;
      if (current === 'game') toLevels();
      else showHome();
      return true;
    });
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
