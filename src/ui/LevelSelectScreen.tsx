import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LEVELS, PACK_SECTIONS } from '../levels';
import { useGameStore } from '../store/gameStore';
import { countStars, isUnlocked, useProgressStore } from '../store/progressStore';
import { Button } from './Button';
import { UNLOCK_ALL_LEVELS } from './devFlags';
import { STRINGS } from './strings';
import { UI } from './theme';

/** Slides and fades in after `delay` ms. */
function Appear({ delay, children }: { delay: number; children: ReactNode }) {
  const progress = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 380,
      delay,
      easing: Easing.out(Easing.back(1.6)),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress]);
  return (
    <Animated.View
      style={{
        opacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
        transform: [
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function LevelSelectScreen() {
  const insets = useSafeAreaInsets();
  const completed = useProgressStore((s) => s.completed);
  const openLevel = useGameStore((s) => s.openLevel);
  const showSkins = useGameStore((s) => s.showSkins);
  const stars = countStars(LEVELS, completed);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}
    >
      <Appear delay={0}>
        <Text style={styles.title}>{STRINGS.appTitle}</Text>
      </Appear>
      <Appear delay={60}>
        <View style={styles.bar}>
          <Text style={styles.stars}>{STRINGS.stars(stars)}</Text>
          <Button label={STRINGS.skins} onPress={showSkins} />
        </View>
      </Appear>
      {PACK_SECTIONS.map((pack, packIndex) => (
        <View key={pack.id} style={styles.pack}>
          <Appear delay={80 + packIndex * 120}>
            <Text style={styles.packName}>{pack.name}</Text>
          </Appear>
          <View style={styles.grid}>
            {pack.levelIndices.map((index) => {
              const level = LEVELS[index];
              if (!level) return null;
              const unlocked = UNLOCK_ALL_LEVELS || isUnlocked(LEVELS, completed, index);
              const progress = completed[level.id];
              const perfect = progress !== undefined && progress.bestMoves <= level.minMoves;
              return (
                <Appear key={level.id} delay={120 + index * 35}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={STRINGS.level(index + 1)}
                    accessibilityState={{ disabled: !unlocked }}
                    disabled={!unlocked}
                    onPress={() => openLevel(index)}
                    style={({ pressed }) => [
                      styles.tile,
                      !unlocked && styles.tileLocked,
                      progress && styles.tileDone,
                      perfect && styles.tilePerfect,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.number, !unlocked && styles.lockedText]}>{index + 1}</Text>
                    {progress && <Text style={[styles.mark, perfect && styles.markPerfect]}>{perfect ? '★' : '✓'}</Text>}
                  </Pressable>
                </Appear>
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: UI.background },
  content: { paddingHorizontal: 20, alignItems: 'center' },
  title: { fontSize: 48, fontWeight: '800', color: UI.accent, letterSpacing: 1, marginBottom: 8 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  stars: { fontSize: 20, fontWeight: '800', color: UI.coin },
  pack: { width: '100%', maxWidth: 420, marginTop: 20 },
  packName: { fontSize: 17, fontWeight: '700', color: UI.ink, marginBottom: 12, marginLeft: 4 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 12,
    width: '100%',
  },
  tile: {
    width: 72,
    height: 72,
    borderRadius: UI.radius,
    backgroundColor: UI.card,
    borderWidth: 1.5,
    borderColor: '#e2d8c8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLocked: { backgroundColor: UI.locked, borderColor: UI.locked },
  tileDone: { borderColor: UI.success },
  tilePerfect: { borderColor: UI.coin },
  pressed: { opacity: 0.7, transform: [{ scale: 0.94 }] },
  number: { fontSize: 26, fontWeight: '800', color: UI.ink },
  lockedText: { color: '#a89c8b' },
  mark: { position: 'absolute', top: 4, right: 7, fontSize: 14, fontWeight: '800', color: UI.success },
  markPerfect: { color: UI.coin },
});
