import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { playSound } from '../audio/audio';
import { feedback } from '../store/feedback';
import { useProgressStore } from '../store/progressStore';
import { DAILY_GIFTS, dayNumber, giftStatus, type Reward } from '../store/rewards';
import { sc, scaledStyles } from './scale';
import { Button } from './Button';
import { STRINGS } from './strings';
import { UI } from './theme';
import { CoinIcon, WalletPill } from './Wallet';

function RewardView({ reward, big }: { reward: Reward; big: boolean }) {
  return (
    <View style={styles.reward}>
      {reward.coins > 0 && (
        <View style={styles.rewardRow}>
          <CoinIcon size={sc(big ? 30 : 22)} />
          <Text style={[styles.rewardText, big && styles.rewardTextBig]}>{reward.coins}</Text>
        </View>
      )}
      {reward.hints > 0 && (
        <Text style={[styles.rewardText, big && styles.rewardTextBig]}>
          💡 ×{reward.hints}
        </Text>
      )}
    </View>
  );
}

function GiftTile({ day, reward, state, wide }: { day: number; reward: Reward; state: 'claimed' | 'today' | 'later'; wide: boolean }) {
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (state !== 'today') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [state, pulse]);
  return (
    <Animated.View
      testID={`gift-day-${day}`}
      style={[
        styles.tile,
        wide && styles.tileWide,
        state === 'today' && styles.tileToday,
        state === 'claimed' && styles.tileClaimed,
        { transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] },
      ]}
    >
      <Text style={[styles.dayLabel, state === 'today' && styles.dayLabelToday]}>{STRINGS.giftDay(day)}</Text>
      <RewardView reward={reward} big={wide} />
      {state === 'claimed' && (
        <View style={styles.check}>
          <Text style={styles.checkText}>✓</Text>
        </View>
      )}
    </Animated.View>
  );
}

/**
 * Daily gift: a 7-day cycle of rewards. Claiming on consecutive days moves along the cycle;
 * missing a day starts it again.
 */
export function DailyGift({ onClose }: { onClose: () => void }) {
  const gift = useProgressStore((s) => s.gift);
  const wallet = useProgressStore((s) => s.wallet);
  const claimDailyGift = useProgressStore((s) => s.claimDailyGift);
  const [enter] = useState(() => new Animated.Value(0));
  const [claimedNow, setClaimedNow] = useState<Reward | null>(null);
  const today = dayNumber(new Date());
  const status = giftStatus(gift, today);

  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }).start();
  }, [enter]);

  const claim = () => {
    const reward = claimDailyGift(today);
    if (!reward) return;
    setClaimedNow(reward);
    playSound('gift');
    feedback().win();
  };

  const tileState = (day: number): 'claimed' | 'today' | 'later' => {
    if (day < status.day || (day === status.day && !status.available)) return 'claimed';
    return day === status.day ? 'today' : 'later';
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.backdrop, { opacity: enter }]} />
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.card,
            {
              opacity: enter,
              transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title}>🎁 {STRINGS.dailyGift}</Text>
            <WalletPill amount={wallet} />
          </View>
          <View style={styles.grid}>
            {DAILY_GIFTS.map((reward, i) => (
              <GiftTile key={i} day={i + 1} reward={reward} state={tileState(i + 1)} wide={i === DAILY_GIFTS.length - 1} />
            ))}
          </View>
          {claimedNow && <Text style={styles.claimed}>{STRINGS.giftReward(claimedNow.coins, claimedNow.hints)}</Text>}
          <View style={styles.actions}>
            {status.available ? (
              <Button label={STRINGS.giftClaim} variant="primary" onPress={claim} />
            ) : (
              <Button label={STRINGS.giftTomorrow} disabled onPress={() => undefined} />
            )}
            <Button label={STRINGS.close} onPress={onClose} />
          </View>
        </Animated.View>
      </View>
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
    backgroundColor: 'rgba(46, 39, 35, 0.45)',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: UI.card,
    borderRadius: 24,
    padding: 18,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: '800', color: UI.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  tile: {
    width: '31.5%',
    minHeight: 84,
    borderRadius: 14,
    backgroundColor: UI.background,
    borderWidth: 2,
    borderColor: '#e6d9c2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  tileWide: { width: '100%', minHeight: 70 },
  tileToday: { borderColor: UI.coin, backgroundColor: '#fff6dc' },
  tileClaimed: { opacity: 0.65 },
  dayLabel: { fontSize: 12, fontWeight: '700', color: UI.muted },
  dayLabelToday: { color: UI.coin },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rewardText: { fontSize: 16, fontWeight: '800', color: UI.ink },
  rewardTextBig: { fontSize: 20 },
  check: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: UI.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  claimed: { textAlign: 'center', fontSize: 20, fontWeight: '900', color: UI.success },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
});
