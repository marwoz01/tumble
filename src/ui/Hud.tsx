import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { difficultyOfLevel } from '../levels';
import { selectShownState, useGameStore } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';
import { HINT_PRICE } from '../store/rewards';
import { sc, scaledStyles } from './scale';
import { Button } from './Button';
import { DIFFICULTY_LOOKS } from './difficultyLook';
import { LivesPill } from './Lives';
import { STRINGS } from './strings';
import { UI } from './theme';

/** Heights the HUD covers, so the camera can fit the board between them. */
export const HUD_TOP_HEIGHT = sc(74);
export const HUD_BOTTOM_HEIGHT = sc(76);

function countBits(bits: number): number {
  let count = 0;
  for (let rest = bits; rest !== 0; rest &= rest - 1) count++;
  return count;
}

/** Briefly pops its content whenever `value` changes. */
function Pop({ value, children }: { value: number; children: ReactNode }) {
  const scale = useState(() => new Animated.Value(1))[0];
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    scale.setValue(1.35);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
  }, [value, scale]);
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}

export function Hud() {
  const insets = useSafeAreaInsets();
  const levelIndex = useGameStore((s) => s.levelIndex);
  const session = useGameStore((s) => s.session);
  const showLevels = useGameStore((s) => s.showLevels);
  const restart = useGameStore((s) => s.restart);
  const shownCoins = useGameStore((s) => selectShownState(s).coins);
  const hint = useGameStore((s) => s.hint);
  const requestHint = useGameStore((s) => s.requestHint);
  const hintsLeft = useProgressStore((s) => s.hints);
  const wallet = useProgressStore((s) => s.wallet);
  const stuck = hint?.kind === 'stuck';
  const totalCoins = session.level.coins.length;
  const collectedCoins = countBits(shownCoins);
  const difficulty = difficultyOfLevel(levelIndex);
  const look = DIFFICULTY_LOOKS[difficulty];

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <View pointerEvents="box-none" style={[styles.top, { paddingTop: insets.top + sc(8) }]}>
        <View style={styles.left}>
          <Button label={STRINGS.levels} onPress={showLevels} />
          <LivesPill compact timer={false} />
        </View>
        <View style={styles.title}>
          <Text style={styles.levelNumber}>{STRINGS.level(levelIndex + 1)}</Text>
          {look && (
            <View style={[styles.tag, { backgroundColor: look.face, borderColor: look.edge }]}>
              <Text style={styles.tagText} numberOfLines={1} adjustsFontSizeToFit>
                {look.icon} {STRINGS.difficulty[difficulty]}
              </Text>
            </View>
          )}
          {totalCoins > 0 && (
            <Pop value={collectedCoins}>
              <Text style={[styles.coins, collectedCoins === totalCoins && styles.coinsDone]}>
                {STRINGS.coins(collectedCoins, totalCoins)}
              </Text>
            </Pop>
          )}
        </View>
        <View style={styles.counter}>
          <Pop value={session.moves}>
            <Text testID="moves" style={styles.counterValue}>{session.moves}</Text>
          </Pop>
          <Text style={styles.counterLabel}>
            {STRINGS.best} {session.level.minMoves}
          </Text>
        </View>
      </View>
      <View pointerEvents="box-none" style={[styles.bottomArea, { paddingBottom: insets.bottom + sc(12) }]}>
        {stuck && <Text style={styles.stuck}>{STRINGS.stuck}</Text>}
        <View pointerEvents="box-none" style={styles.bottom}>
          <Button label={`↻  ${STRINGS.restart}`} variant={stuck ? 'primary' : 'secondary'} onPress={restart} />
          <Button
            label={hintsLeft > 0 ? STRINGS.hint(hintsLeft) : STRINGS.buyHint(HINT_PRICE)}
            onPress={requestHint}
            disabled={session.status !== 'playing' || (hintsLeft === 0 && wallet < HINT_PRICE && hint === null)}
          />
        </View>
      </View>
    </View>
  );
}

const styles = scaledStyles({
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, alignItems: 'center' },
  tag: { marginTop: 2, maxWidth: '100%', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 8, borderWidth: 1.5 },
  tagText: { fontSize: 11, fontWeight: '900', color: '#ffffff' },
  levelNumber: { fontSize: 18, fontWeight: '700', color: UI.ink },
  coins: { fontSize: 15, fontWeight: '700', color: UI.coin, marginTop: 2 },
  coinsDone: { color: UI.success },
  counter: { minWidth: 72, alignItems: 'flex-end' },
  counterValue: { fontSize: 24, fontWeight: '700', color: UI.ink, fontVariant: ['tabular-nums'] },
  counterLabel: { fontSize: 12, color: UI.muted },
  bottomArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    gap: 10,
  },
  bottom: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  stuck: {
    fontSize: 14,
    fontWeight: '600',
    color: UI.ink,
    backgroundColor: UI.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: UI.radius,
    overflow: 'hidden',
  },
});
