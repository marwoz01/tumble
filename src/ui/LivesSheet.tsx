import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { playSound } from '../audio/audio';
import { useGameStore } from '../store/gameStore';
import { LIVES_REFILL_PRICE, formatCountdown } from '../store/lives';
import { useProgressStore } from '../store/progressStore';
import { HeartIcon, useLives } from './Lives';
import { sc, scaledStyles } from './scale';
import { STRINGS } from './strings';
import { CoinIcon } from './Wallet';

/**
 * How long the rewarded ad runs. PLACEHOLDER: no ad network is connected yet, so the "ad" is a countdown that
 * grants the life. Replace `useRewardedAd` with a real rewarded ad (e.g. AdMob) before release.
 */
const AD_SECONDS = 5;

function useRewardedAd(onReward: () => void) {
  /** When the "ad" ends (ms since epoch), while one is playing. */
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(AD_SECONDS);
  const reward = useRef(onReward);
  useEffect(() => {
    reward.current = onReward;
  });
  useEffect(() => {
    if (end === null) return;
    const timer = setInterval(() => {
      const seconds = Math.ceil((end - Date.now()) / 1000);
      if (seconds > 0) {
        setLeft(seconds);
        return;
      }
      clearInterval(timer);
      setEnd(null);
      reward.current();
    }, 200);
    return () => clearInterval(timer);
  }, [end]);
  return {
    playing: end !== null,
    left,
    start: () => {
      setLeft(AD_SECONDS);
      setEnd(Date.now() + AD_SECONDS * 1000);
    },
  };
}

function SheetButton({
  color,
  edge,
  onPress,
  disabled = false,
  accessibilityLabel,
  children,
}: {
  color: string;
  edge: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        playSound('tap');
        onPress();
      }}
      style={disabled && styles.disabled}
    >
      {({ pressed }) => (
        <View style={styles.buttonBox}>
          <View style={[styles.button, styles.buttonEdge, { backgroundColor: edge }]} />
          <View style={[styles.button, { backgroundColor: color, transform: [{ translateY: pressed ? sc(4) : 0 }] }]}>
            <View style={styles.buttonShine} />
            {children}
          </View>
        </View>
      )}
    </Pressable>
  );
}

/**
 * "Out of lives": shown after the last life fell off the board, or on opening a level with none left.
 * The next life counts down; an ad gives one now, coins buy a full set. Once a life is back, play goes on.
 */
export function LivesSheet() {
  const close = useGameStore((s) => s.closeLivesPrompt);
  const continueWithLives = useGameStore((s) => s.continueWithLives);
  const wallet = useProgressStore((s) => s.wallet);
  const addLife = useProgressStore((s) => s.addLife);
  const buyLives = useProgressStore((s) => s.buyLives);
  const { count, nextIn } = useLives();
  const [pop] = useState(() => new Animated.Value(0));
  const ad = useRewardedAd(() => {
    addLife();
    playSound('gift');
    continueWithLives();
  });

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }).start();
  }, [pop]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.backdrop, { opacity: pop }]} />
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.card,
            { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title}>{STRINGS.outOfLives}</Text>
          </View>
          <View style={styles.body}>
            <HeartIcon size={sc(84)} value={count} />
            {count > 0 ? (
              <SheetButton color="#4cc26a" edge="#2e8a46" accessibilityLabel={STRINGS.keepPlaying} onPress={continueWithLives}>
                <Text style={styles.buttonLabel}>▶ {STRINGS.keepPlaying}</Text>
              </SheetButton>
            ) : (
              <View style={styles.timerBox}>
                <Text style={styles.timerLabel}>{STRINGS.nextLifeIn}</Text>
                <Text style={styles.timer} testID="next-life">
                  {formatCountdown(nextIn ?? 0)}
                </Text>
              </View>
            )}
            <Text style={styles.note}>{STRINGS.outOfLivesBody}</Text>
            <SheetButton
              color="#3d8ef0"
              edge="#1f5fb0"
              accessibilityLabel={STRINGS.watchAd}
              disabled={ad.playing}
              onPress={ad.start}
            >
              <Text style={styles.buttonLabel}>{ad.playing ? STRINGS.adPlaying(ad.left) : `▶ ${STRINGS.watchAd}`}</Text>
              {!ad.playing && <Text style={styles.buttonBadge}>{STRINGS.adReward}</Text>}
            </SheetButton>
            <SheetButton
              color="#f5b82e"
              edge="#b57d0c"
              accessibilityLabel={`${STRINGS.refillLives} ${LIVES_REFILL_PRICE}`}
              disabled={wallet < LIVES_REFILL_PRICE || ad.playing}
              onPress={() => {
                if (!buyLives()) return;
                playSound('purchase');
                continueWithLives();
              }}
            >
              <Text style={[styles.buttonLabel, styles.darkLabel]}>{STRINGS.refillLives}</Text>
              <View style={styles.price}>
                <CoinIcon size={sc(22)} />
                <Text style={styles.priceText}>{LIVES_REFILL_PRICE}</Text>
              </View>
            </SheetButton>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={STRINGS.close}
            onPress={() => {
              playSound('tap');
              close();
            }}
            hitSlop={10}
            style={styles.closeButton}
          >
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = scaledStyles({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10, 18, 40, 0.6)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: {
    width: 320,
    maxWidth: '100%',
    borderRadius: 26,
    backgroundColor: '#2a64b3',
    borderWidth: 3,
    borderColor: '#163a70',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  header: { backgroundColor: '#1d4a8c', paddingVertical: 14, alignItems: 'center' },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  body: { alignItems: 'center', padding: 20, gap: 14 },
  timerBox: { alignItems: 'center' },
  timerLabel: { fontSize: 14, fontWeight: '800', color: '#cfe0ff' },
  timer: { fontSize: 34, fontWeight: '900', color: '#ffffff', fontVariant: ['tabular-nums'] },
  note: { fontSize: 13, fontWeight: '700', color: '#cfe0ff', textAlign: 'center' },
  buttonBox: { width: 260, height: 58 },
  button: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  buttonEdge: { top: 6 },
  buttonShine: {
    position: 'absolute',
    top: 4,
    left: 12,
    right: 12,
    height: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  buttonLabel: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 0.5,
  },
  darkLabel: { color: '#5a3a00', textShadowColor: 'rgba(255,255,255,0.4)' },
  buttonBadge: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ffffff',
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  price: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  priceText: { fontSize: 16, fontWeight: '900', color: '#ffffff' },
  disabled: { opacity: 0.45 },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#e5484d',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 16, fontWeight: '900', color: '#ffffff' },
});
