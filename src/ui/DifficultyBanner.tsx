import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { playSound } from '../audio/audio';
import { difficultyOfLevel } from '../levels';
import { useGameStore } from '../store/gameStore';
import { DIFFICULTY_LOOKS } from './difficultyLook';
import { scaledStyles } from './scale';
import { STRINGS } from './strings';

/** Seconds the warning stays up before it fades away. */
const HOLD_MS = 1500;

/**
 * Opening a hard level: a big ribbon ("Hard level!") slams in over the board, wobbles, and fades out.
 * Touches go through it, so the player can start right away.
 */
export function DifficultyBanner() {
  const levelIndex = useGameStore((s) => s.levelIndex);
  const introSerial = useGameStore((s) => s.introSerial);
  const difficulty = difficultyOfLevel(levelIndex);
  const look = DIFFICULTY_LOOKS[difficulty];
  const [show] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!look) return;
    show.setValue(0);
    const animation = Animated.sequence([
      Animated.delay(250),
      Animated.spring(show, { toValue: 1, friction: 4, tension: 120, useNativeDriver: true }),
      Animated.delay(HOLD_MS),
      Animated.timing(show, { toValue: 2, duration: 350, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]);
    const sound = setTimeout(() => playSound('fall'), 250);
    animation.start();
    return () => {
      clearTimeout(sound);
      animation.stop();
    };
  }, [introSerial, look, show]);

  if (!look) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      <Animated.View
        style={[
          styles.ribbon,
          { backgroundColor: look.face, borderColor: look.edge },
          {
            opacity: show.interpolate({ inputRange: [0, 0.3, 1, 2], outputRange: [0, 1, 1, 0] }),
            transform: [
              { scale: show.interpolate({ inputRange: [0, 1, 2], outputRange: [2.2, 1, 0.8] }) },
              { rotate: show.interpolate({ inputRange: [0, 1, 2], outputRange: ['-12deg', '-4deg', '-4deg'] }) },
            ],
          },
        ]}
      >
        <Text style={styles.icon}>{look.icon}</Text>
        <Text style={styles.text}>{STRINGS.difficultyIntro[difficulty]}</Text>
      </Animated.View>
    </View>
  );
}

const styles = scaledStyles({
  center: { alignItems: 'center', justifyContent: 'center' },
  ribbon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 4,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  icon: { fontSize: 30 },
  text: {
    fontSize: 28,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
});
