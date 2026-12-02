import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { currentMusicBiome, initAudio, setMusicBiome } from './src/audio/audio';
import { musicBiomeFor } from './src/audio/musicChoice';
import { adNetwork, startAds } from './src/ads/adNetwork';
import { AD_FREE_LEVELS } from './src/store/adPacing';
import { setAds } from './src/store/ads';
import { setFeedback } from './src/store/feedback';
import { useGameStore } from './src/store/gameStore';
import { useProgressStore } from './src/store/progressStore';
import { ArtPreloader } from './src/ui/ArtPreloader';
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
setAds(adNetwork);
initAudio();
applyWebDebugParams();

export default function App() {
  const screen = useGameStore((s) => s.screen);

  // Android back button: one step back (level → biome → world → home); on the home screen it leaves the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => useGameStore.getState().goBack());
    return () => subscription.remove();
  }, []);

  // Ads, with Google's consent form where the law asks for it, start at the first app start after the ad-free
  // levels are finished: a new player never sees the form, and it never pops up in the middle of a game.
  useEffect(() => {
    const start = () => {
      if (Object.keys(useProgressStore.getState().completed).length >= AD_FREE_LEVELS) startAds();
    };
    if (useProgressStore.persist.hasHydrated()) start();
    return useProgressStore.persist.onFinishHydration(start);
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
        </ErrorBoundary>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: UI.background },
});
