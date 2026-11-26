import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { LEVELS } from '../levels';
import { useGameStore } from '../store/gameStore';
import { Button } from './Button';
import { STRINGS } from './strings';
import { UI } from './theme';

/** Let the confetti fly for a moment before the card covers the board. */
const CARD_DELAY_MS = 550;

export function WinOverlay() {
  const visible = useGameStore((s) => s.winVisible);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const moves = useGameStore((s) => s.session.moves);
  const minMoves = useGameStore((s) => s.session.level.minMoves);
  const openLevel = useGameStore((s) => s.openLevel);
  const restart = useGameStore((s) => s.restart);
  const showLevels = useGameStore((s) => s.showLevels);
  const hintEarned = useGameStore((s) => s.hintEarned);

  const backdrop = useState(() => new Animated.Value(0))[0];
  const card = useState(() => new Animated.Value(0))[0];
  const title = useState(() => new Animated.Value(0))[0];
  const badge = useState(() => new Animated.Value(0))[0];
  const actions = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    const parts = [backdrop, card, title, badge, actions];
    if (!visible) {
      parts.forEach((value) => value.setValue(0));
      return;
    }
    const spring = (value: Animated.Value, friction = 6) =>
      Animated.spring(value, { toValue: 1, friction, tension: 90, useNativeDriver: true });
    const after = (ms: number, animation: Animated.CompositeAnimation) =>
      Animated.sequence([Animated.delay(CARD_DELAY_MS + ms), animation]);
    // Fixed offsets instead of waiting for each spring to settle, so the card fills in briskly.
    const animation = Animated.parallel([
      after(0, Animated.timing(backdrop, { toValue: 1, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true })),
      after(0, spring(card, 7)),
      after(140, spring(title, 4)),
      after(280, spring(badge, 3)),
      after(400, spring(actions, 8)),
    ]);
    animation.start();
    return () => animation.stop();
  }, [visible, backdrop, card, title, badge, actions]);

  if (!visible) return null;
  const hasNext = levelIndex + 1 < LEVELS.length;
  const perfect = moves <= minMoves;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Dims the board but lets touches through, so the HUD ("Poziomy", restart) stays usable. */}
      <Animated.View pointerEvents="none" style={[styles.backdrop, { opacity: backdrop }]} />
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.card,
            {
              opacity: card,
              transform: [
                { translateY: card.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) },
                { scale: card.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
              ],
            },
          ]}
        >
          <Animated.Text
            style={[
              styles.title,
              { opacity: title, transform: [{ scale: title.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] },
            ]}
          >
            {STRINGS.winTitle}
          </Animated.Text>
          <Animated.View
            style={{
              opacity: badge,
              transform: [
                { scale: badge.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
                { rotate: badge.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '0deg'] }) },
              ],
            }}
          >
            {perfect ? (
              <Text style={styles.perfect}>★ {STRINGS.winPerfect}</Text>
            ) : (
              <Text style={styles.moves}>{STRINGS.winMoves(moves, minMoves)}</Text>
            )}
            {hintEarned && <Text style={styles.earned}>{STRINGS.hintEarned}</Text>}
          </Animated.View>
          <Animated.View
            style={[
              styles.actions,
              {
                opacity: actions,
                transform: [{ translateY: actions.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
              },
            ]}
          >
            <Button label={STRINGS.again} onPress={restart} />
            {hasNext ? (
              <Button label={STRINGS.next} variant="primary" onPress={() => openLevel(levelIndex + 1)} />
            ) : (
              <Button label={STRINGS.levels} variant="primary" onPress={showLevels} />
            )}
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(46, 39, 35, 0.3)',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: UI.card,
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 26,
    alignItems: 'center',
    gap: 12,
    minWidth: 280,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  title: { fontSize: 30, fontWeight: '800', color: UI.ink },
  perfect: { fontSize: 22, fontWeight: '800', color: UI.coin },
  moves: { fontSize: 16, color: UI.muted },
  earned: { fontSize: 14, fontWeight: '700', color: UI.success, textAlign: 'center', marginTop: 6 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
