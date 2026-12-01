import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { currentMusicBiome, initAudio, setMusicBiome } from './src/audio/audio';
import { musicBiomeFor } from './src/audio/musicChoice';
import { setFeedback } from './src/store/feedback';
import { useGameStore } from './src/store/gameStore';
import { useProgressStore } from './src/store/progressStore';
import { ArtPreloader } from './src/ui/ArtPreloader';
import { ErrorBoundary } from './src/ui/ErrorBoundary';
import { GameScreen } from './src/ui/GameScreen';
import { hapticFeedback } from './src/ui/haptics';
import { HomeScreen } from './src/ui/HomeScreen';
import { LivesSheet } from './src/ui/LivesSheet';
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
  const livesPrompt = useGameStore((s) => s.livesPrompt);

  // Android back button: closes the "out of lives" sheet, or one step back (level → biome → world → home);
  // on the home screen it leaves the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const game = useGameStore.getState();
      if (game.livesPrompt) {
        game.closeLivesPrompt();
        return true;
      }
      return game.goBack();
    });
    return () => subscription.remove();
  }, []);

  // The music follows the level being played; in the menus whatever plays keeps playing (see musicBiomeFor).
  useEffect(() => {
    const update = () => {
      // Wait for the saved progress: the first loop is the biome the player has reached, and it then stays.
      if (!useProgressStore.persist.hasHydrated()) return;
      const { screen: current, levelIndex } = useGameStore.getState();
      setMusicBiome(musicBiomeFor(current, levelIndex, currentMusicBiome(), useProgressStore.getState().completed));
    };
    update();
    const stopGame = useGameStore.subscribe(update);
    const stopProgress = useProgressStore.subscribe(update);
    const stopHydration = useProgressStore.persist.onFinishHydration(update);
    return () => {
      stopGame();
      stopProgress();
      stopHydration();
    };
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ArtPreloader />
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
          {livesPrompt && <LivesSheet />}
        </ErrorBoundary>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: UI.background },
});
