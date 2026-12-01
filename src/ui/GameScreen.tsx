import { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Direction } from '../game/types';
import { GameCanvas } from '../scene/GameCanvas';
import { directionForSwipe } from '../scene/swipeMapping';
import { useGameStore } from '../store/gameStore';
import { DifficultyBanner } from './DifficultyBanner';
import { HUD_BOTTOM_HEIGHT, HUD_TOP_HEIGHT, Hud } from './Hud';
import { UI } from './theme';
import { WinOverlay } from './WinOverlay';

function handleSwipe(dx: number, dy: number): void {
  const direction = directionForSwipe(dx, dy);
  if (direction) useGameStore.getState().move(direction);
}

/** Arrow keys on the web preview (east = right-down on screen, south = left-down). */
const KEY_DIRECTIONS: Readonly<Record<string, Direction>> = {
  ArrowUp: 'north',
  ArrowDown: 'south',
  ArrowLeft: 'west',
  ArrowRight: 'east',
};

export function GameScreen() {
  const level = useGameStore((s) => s.session.level);
  const safe = useSafeAreaInsets();
  const insets = useMemo(
    () => ({ top: safe.top + HUD_TOP_HEIGHT, bottom: safe.bottom + HUD_BOTTOM_HEIGHT }),
    [safe.top, safe.bottom],
  );

  const swipe = usePanGesture({
    minDistance: 10,
    maxPointers: 1,
    runOnJS: true,
    onDeactivate: (event) => {
      if (!event.canceled) handleSwipe(event.translationX, event.translationY);
    },
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (event: KeyboardEvent) => {
      const direction = KEY_DIRECTIONS[event.key];
      if (!direction) return;
      event.preventDefault();
      useGameStore.getState().move(direction);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <View style={styles.screen}>
      <GestureDetector gesture={swipe}>
        <View style={styles.screen} collapsable={false}>
          <GameCanvas level={level} insets={insets} />
        </View>
      </GestureDetector>
      <Hud />
      <DifficultyBanner />
      <WinOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: UI.background },
});
