import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LEVELS } from '../levels';
import { HomeScene } from '../scene/HomeScene';
import { useGameStore } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';
import { dayNumber, giftStatus } from '../store/rewards';
import { sc, scaledStyles } from './scale';
import { Button } from './Button';
import { ChunkyButton } from './ChunkyButton';
import { DailyGift } from './DailyGift';
import { SettingsSheet } from './SettingsSheet';
import { STRINGS } from './strings';
import { UI } from './theme';
import { WalletPill } from './Wallet';

/** The daily gift pops up by itself only once per app start. */
let giftOfferedThisRun = false;

/** The level the big button opens: the first one not finished yet (or the last one). */
function nextLevelIndex(completed: Readonly<Record<string, unknown>>): number {
  const index = LEVELS.findIndex((level) => completed[level.id] === undefined);
  return index < 0 ? LEVELS.length - 1 : index;
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const completed = useProgressStore((s) => s.completed);
  const wallet = useProgressStore((s) => s.wallet);
  const gift = useProgressStore((s) => s.gift);
  const openLevel = useGameStore((s) => s.openLevel);
  const showLevels = useGameStore((s) => s.showLevels);
  const showSkins = useGameStore((s) => s.showSkins);
  const giftReady = giftStatus(gift, dayNumber(new Date())).available;
  const [giftOpen, setGiftOpen] = useState(() => giftReady && !giftOfferedThisRun);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const next = nextLevelIndex(completed);

  const [intro] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (giftOpen) giftOfferedThisRun = true;
  }, [giftOpen]);
  useEffect(() => {
    Animated.spring(intro, { toValue: 1, friction: 5, tension: 50, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [intro, pulse]);

  return (
    <View style={styles.screen}>
      <HomeScene />

      <View style={[styles.topBar, { paddingTop: insets.top + sc(10) }]} pointerEvents="box-none">
        <Button label="⚙️" accessibilityLabel={STRINGS.settings} onPress={() => setSettingsOpen(true)} />
        <WalletPill amount={wallet} />
      </View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.titleBox,
          { top: insets.top + sc(84) },
          {
            opacity: intro,
            transform: [
              { translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) },
              { scale: intro.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
            ],
          },
        ]}
      >
        <Text style={styles.titleShadow}>{STRINGS.appTitle}</Text>
        <Text style={styles.title}>{STRINGS.appTitle}</Text>
      </Animated.View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + sc(28) }]} pointerEvents="box-none">
        <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
          <ChunkyButton
            label={`▶  ${STRINGS.level(next + 1)}`}
            accessibilityLabel={STRINGS.play}
            onPress={() => openLevel(next)}
          />
        </Animated.View>
        <View style={styles.row}>
          <ChunkyButton
            shape="round"
            label="🗺️"
            caption={STRINGS.levels}
            color="#5fb3a6"
            edge="#3a7f74"
            onPress={showLevels}
          />
          <ChunkyButton
            shape="round"
            label="🎨"
            caption={STRINGS.skins}
            color="#8f79d8"
            edge="#5e4aa3"
            onPress={showSkins}
          />
          <ChunkyButton
            shape="round"
            label="🎁"
            caption={STRINGS.dailyGift}
            color="#f0b43c"
            edge="#b67e14"
            badge={giftReady}
            onPress={() => setGiftOpen(true)}
          />
        </View>
      </View>

      {giftOpen && <DailyGift onClose={() => setGiftOpen(false)} />}
      {settingsOpen && <SettingsSheet onClose={() => setSettingsOpen(false)} />}
    </View>
  );
}

const styles = scaledStyles({
  screen: { flex: 1, backgroundColor: UI.background },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  titleBox: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  title: { fontSize: 64, fontWeight: '900', color: UI.accent, letterSpacing: 1 },
  titleShadow: {
    position: 'absolute',
    top: 5,
    fontSize: 64,
    fontWeight: '900',
    color: '#8c3523',
    letterSpacing: 1,
    opacity: 0.35,
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: 22 },
  row: { flexDirection: 'row', gap: 26 },
});
