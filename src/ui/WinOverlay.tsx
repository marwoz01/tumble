import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playSound } from '../audio/audio';
import { feedback } from '../store/feedback';
import { nextLevelAfterWin, useGameStore } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';
import { sc, scaledStyles } from './scale';
import { Button } from './Button';
import { STRINGS } from './strings';
import { UI } from './theme';
import { CoinIcon, WalletPill } from './Wallet';
import { localize } from '../i18n/language';
import { skinById } from '../scene/skins';
import { difficultyOfLevel } from '../levels';
import { DIFFICULTY_COIN_MULTIPLIER } from '../store/rewards';
import { DIFFICULTY_LOOKS } from './difficultyLook';

/** Let the confetti fly for a moment before the card covers the board. */
const CARD_DELAY_MS = 550;
/** The coins leave the card once it has filled in. */
const COINS_DELAY_MS = CARD_DELAY_MS + 700;
const COIN_FLIGHT_MS = 650;
const COIN_STAGGER_MS = 70;
const COIN_SIZE = sc(26);
const PILL_HEIGHT = sc(38);

interface FlyingCoin {
  readonly progress: Animated.Value;
  /** Sideways swing at the top of the arc, so the coins fan out. */
  readonly swing: number;
  readonly lift: number;
}

function coinCount(amount: number): number {
  return Math.min(12, Math.max(3, Math.round(amount / 3)));
}

/**
 * Coins burst out of the card and fly into the wallet in the corner; the wallet counts up as each one lands.
 * Returns the amount the wallet should show right now.
 */
function useCoinShower(visible: boolean, reward: number, wallet: number) {
  // A fresh set of coins for every win; the fan-out is fixed per coin so renders stay pure.
  const coins = useMemo<FlyingCoin[]>(
    () =>
      visible && reward > 0
        ? Array.from({ length: coinCount(reward) }, (_, i) => ({
            progress: new Animated.Value(0),
            swing: (((i * 7) % 11) - 5) * 30,
            lift: 60 + ((i * 5) % 7) * 12,
          }))
        : [],
    [visible, reward],
  );
  /** Landed coins of the current set (counted per set, so a new win starts from zero). */
  const [landed, setLanded] = useState<{ batch: readonly FlyingCoin[] | null; count: number }>({ batch: null, count: 0 });

  useEffect(() => {
    if (coins.length === 0) return;
    const animation = Animated.parallel(
      coins.map((coin, i) =>
        Animated.sequence([
          Animated.delay(COINS_DELAY_MS + i * COIN_STAGGER_MS),
          Animated.timing(coin.progress, {
            toValue: 1,
            duration: COIN_FLIGHT_MS,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    // Count the landings with timers (native-driven animations do not report each coin's end).
    const timers = coins.map((_, i) =>
      setTimeout(() => {
        setLanded((prev) => ({ batch: coins, count: prev.batch === coins ? prev.count + 1 : 1 }));
        feedback().roll();
        playSound('coinTick', { rate: 1 + i * 0.06 });
      }, COINS_DELAY_MS + i * COIN_STAGGER_MS + COIN_FLIGHT_MS),
    );
    animation.start();
    return () => {
      animation.stop();
      timers.forEach(clearTimeout);
    };
  }, [coins]);

  const count = coins.length;
  const arrived = landed.batch === coins ? landed.count : 0;
  const shown = count === 0 ? wallet : wallet - reward + Math.round((reward * arrived) / count);
  return { coins, shown };
}

export function WinOverlay() {
  const visible = useGameStore((s) => s.winVisible);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const moves = useGameStore((s) => s.session.moves);
  const minMoves = useGameStore((s) => s.session.level.minMoves);
  const openLevel = useGameStore((s) => s.openLevel);
  const restart = useGameStore((s) => s.restart);
  const showBiomes = useGameStore((s) => s.showBiomes);
  const reward = useGameStore((s) => s.lastReward);
  const wallet = useProgressStore((s) => s.wallet);
  const completed = useProgressStore((s) => s.completed);
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [pillWidth, setPillWidth] = useState(90);

  const [backdrop] = useState(() => new Animated.Value(0));
  const [card] = useState(() => new Animated.Value(0));
  const [title] = useState(() => new Animated.Value(0));
  const [badge] = useState(() => new Animated.Value(0));
  const [payout] = useState(() => new Animated.Value(0));
  const [actions] = useState(() => new Animated.Value(0));
  const shower = useCoinShower(visible, reward?.coins ?? 0, wallet);

  useEffect(() => {
    const parts = [backdrop, card, title, badge, payout, actions];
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
      after(420, spring(payout, 4)),
      after(560, spring(actions, 8)),
    ]);
    animation.start();
    return () => animation.stop();
  }, [visible, backdrop, card, title, badge, payout, actions]);

  if (!visible) return null;
  const next = nextLevelAfterWin(levelIndex, completed);
  const perfect = moves <= minMoves;
  const difficulty = difficultyOfLevel(levelIndex);
  const hardLook = DIFFICULTY_LOOKS[difficulty];
  const boosted = hardLook !== null && reward !== null && (reward.firstWin || reward.firstPerfect);
  // Flight path: from the middle of the card to the wallet in the top-right corner.
  const startX = window.width / 2 - COIN_SIZE / 2;
  const startY = window.height / 2 + sc(20);
  const endX = window.width - sc(16) - pillWidth + sc(5);
  const endY = insets.top + sc(12) + (PILL_HEIGHT - COIN_SIZE) / 2;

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
              <View style={styles.ribbon}>
                <Text style={styles.ribbonText}>★ {STRINGS.winPerfect}</Text>
              </View>
            ) : (
              <Text style={styles.moves}>{STRINGS.winMoves(moves, minMoves)}</Text>
            )}
          </Animated.View>
          {reward && (
            <Animated.View
              style={[
                styles.payout,
                { opacity: payout, transform: [{ scale: payout.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] },
              ]}
            >
              {reward.coins > 0 && (
                <View style={styles.payoutRow}>
                  <CoinIcon size={sc(30)} />
                  <Text style={styles.payoutCoins}>+{reward.coins}</Text>
                </View>
              )}
              {boosted && hardLook && (
                <Text style={[styles.multiplier, { backgroundColor: hardLook.face, borderColor: hardLook.edge }]}>
                  {hardLook.icon} {STRINGS.rewardMultiplier(DIFFICULTY_COIN_MULTIPLIER[difficulty])}
                </Text>
              )}
              {reward.hints > 0 && <Text style={styles.earned}>{STRINGS.hintEarned}</Text>}
              {reward.biomeSkin && (
                <Text style={styles.skinEarned}>{STRINGS.biomeSkinEarned(localize(skinById(reward.biomeSkin).name))}</Text>
              )}
            </Animated.View>
          )}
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
            {next !== null ? (
              <Button label={STRINGS.next} variant="primary" onPress={() => openLevel(next)} />
            ) : (
              <Button label={STRINGS.next} variant="primary" onPress={showBiomes} />
            )}
          </Animated.View>
        </Animated.View>
      </View>

      <Animated.View style={[styles.walletSlot, { top: insets.top + sc(12), opacity: backdrop }]} pointerEvents="none">
        <WalletPill amount={shower.shown} onLayout={(event) => setPillWidth(event.nativeEvent.layout.width)} />
      </Animated.View>

      {shower.coins.map((coin, i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          style={[
            styles.flying,
            {
              opacity: coin.progress.interpolate({ inputRange: [0, 0.05, 0.92, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                {
                  translateX: coin.progress.interpolate({
                    inputRange: [0, 0.35, 1],
                    outputRange: [startX, startX + coin.swing, endX],
                  }),
                },
                {
                  translateY: coin.progress.interpolate({
                    inputRange: [0, 0.35, 1],
                    outputRange: [startY, startY - coin.lift, endY],
                  }),
                },
                { scale: coin.progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1.25, 0.8] }) },
              ],
            },
          ]}
        >
          <CoinIcon size={COIN_SIZE} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = scaledStyles({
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
  ribbon: {
    backgroundColor: UI.accent,
    paddingHorizontal: 22,
    paddingVertical: 8,
    borderRadius: 10,
    transform: [{ rotate: '-3deg' }],
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  ribbonText: { fontSize: 22, fontWeight: '900', color: '#fff6d8', letterSpacing: 1 },
  moves: { fontSize: 16, color: UI.muted },
  payout: { alignItems: 'center', gap: 4 },
  payoutRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  payoutCoins: { fontSize: 28, fontWeight: '900', color: UI.coin },
  multiplier: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 2,
    overflow: 'hidden',
  },
  earned: { fontSize: 14, fontWeight: '700', color: UI.success, textAlign: 'center' },
  skinEarned: { fontSize: 16, fontWeight: '900', color: UI.accent, textAlign: 'center', marginTop: 4 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  walletSlot: { position: 'absolute', right: 16 },
  flying: { position: 'absolute', left: 0, top: 0 },
});
