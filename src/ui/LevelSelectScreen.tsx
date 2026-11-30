import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playSound } from '../audio/audio';
import { localize } from '../i18n/language';
import { LEVELS, PACK_SECTIONS } from '../levels';
import { skinById } from '../scene/skins';
import { useGameStore } from '../store/gameStore';
import { countStars, isUnlocked, useProgressStore } from '../store/progressStore';
import { sc, scaledStyles } from './scale';
import { Button } from './Button';
import { UNLOCK_ALL_LEVELS } from './devFlags';
import { STRINGS } from './strings';
import { UI } from './theme';
import { WalletPill } from './Wallet';

/** Vertical distance between levels on the path, and the path's sideways zigzag (fractions of the width). */
const ROW = 96;
const ZIGZAG = [0.5, 0.74, 0.5, 0.26] as const;
const TILE = 66;
const DEPTH = 10;

type NodeState = 'perfect' | 'done' | 'current' | 'open' | 'locked';

const NODE_COLORS: Readonly<Record<NodeState, { face: string; edge: string; ink: string }>> = {
  perfect: { face: '#f2c440', edge: '#b8861a', ink: '#5a3d00' },
  done: { face: '#7cc07a', edge: '#4c8a4a', ink: '#ffffff' },
  current: { face: UI.accent, edge: '#a8402b', ink: '#ffffff' },
  open: { face: '#f3e9d6', edge: '#cdbd9f', ink: UI.ink },
  locked: { face: '#ddd3c3', edge: '#bdb09b', ink: '#a39684' },
};

/** Pack banners get their own colour, so each chapter of the journey feels like a new place. */
const PACK_COLORS = ['#e2795f', '#c9a15a', '#8f79d8', '#5fb3a6', '#5a9bd8', '#c96aa0', '#7c8a5a'] as const;

/** Pops in after `delay` ms. */
function Appear({ delay, children }: { delay: number; children: ReactNode }) {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 360,
      delay,
      easing: Easing.out(Easing.back(1.8)),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress]);
  return (
    <Animated.View
      style={{
        opacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
        transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

/** The player's block standing on the current level, bobbing gently. */
function Avatar() {
  const skin = skinById(useProgressStore((s) => s.skin));
  const [bob] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);
  const front = skin.swatch[0] ?? skin.color;
  const side = skin.swatch[1] ?? skin.color;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.avatar, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }]}
    >
      <View style={[styles.avatarTop, { backgroundColor: front }]} />
      <View style={styles.avatarBody}>
        <View style={[styles.avatarFront, { backgroundColor: front }]} />
        <View style={[styles.avatarSide, { backgroundColor: side }]} />
      </View>
    </Animated.View>
  );
}

function LevelNode({ index, state, onPress }: { index: number; state: NodeState; onPress: () => void }) {
  const colors = NODE_COLORS[state];
  const locked = state === 'locked';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={STRINGS.level(index + 1)}
      accessibilityState={{ disabled: locked }}
      disabled={locked}
      onPress={() => {
        playSound('tap');
        onPress();
      }}
    >
      {({ pressed }) => (
        <View style={styles.node}>
          <View style={[styles.tile, styles.tileEdge, { backgroundColor: colors.edge }]} />
          <View
            style={[styles.tile, { backgroundColor: colors.face, transform: [{ translateY: pressed ? sc(DEPTH - 2) : 0 }] }]}
          >
            <View style={styles.tileShine} />
            <Text style={[styles.number, { color: colors.ink }]}>{locked ? '🔒' : index + 1}</Text>
          </View>
          {(state === 'perfect' || state === 'done') && (
            <View style={[styles.mark, state === 'perfect' ? styles.markPerfect : styles.markDone]}>
              <Text style={styles.markText}>{state === 'perfect' ? '★' : '✓'}</Text>
            </View>
          )}
          {state === 'current' && <Avatar />}
        </View>
      )}
    </Pressable>
  );
}

/** The level map: every pack is a stretch of a winding path, one chunky tile per level. */
export function LevelSelectScreen() {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const completed = useProgressStore((s) => s.completed);
  const wallet = useProgressStore((s) => s.wallet);
  const openLevel = useGameStore((s) => s.openLevel);
  const showHome = useGameStore((s) => s.showHome);
  const stars = countStars(LEVELS, completed);
  const width = Math.min(window.width, sc(440));
  const firstOpen = LEVELS.findIndex((level) => completed[level.id] === undefined);
  const current = firstOpen < 0 ? LEVELS.length - 1 : firstOpen;
  const scroll = useRef<ScrollViewInstance>(null);
  const scrolled = useRef(false);

  const stateOf = (index: number): NodeState => {
    const level = LEVELS[index];
    const progress = level ? completed[level.id] : undefined;
    if (level && progress) return progress.bestMoves <= level.minMoves ? 'perfect' : 'done';
    if (index === current) return 'current';
    return UNLOCK_ALL_LEVELS || isUnlocked(LEVELS, completed, index) ? 'open' : 'locked';
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + sc(8) }]}>
        <Button label="←" accessibilityLabel={STRINGS.back} onPress={showHome} />
        <View style={styles.titleBox}>
          <Text style={styles.title}>{STRINGS.levels}</Text>
          <Text style={styles.stars}>{STRINGS.stars(stars)}</Text>
        </View>
        <WalletPill amount={wallet} />
      </View>

      <ScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + sc(40) }]}>
        {PACK_SECTIONS.map((pack, packIndex) => {
          const packStars = pack.levelIndices.filter((i) => stateOf(i) === 'perfect').length;
          const accent = PACK_COLORS[packIndex % PACK_COLORS.length] ?? UI.accent;
          const height = sc(pack.levelIndices.length * ROW + 10);
          return (
            <View
              key={pack.id}
              style={styles.pack}
              onLayout={(event) => {
                // Open the journey at the level the player is on.
                if (scrolled.current || !pack.levelIndices.includes(current)) return;
                scrolled.current = true;
                const row = pack.levelIndices.indexOf(current);
                const y = event.nativeEvent.layout.y + sc(80 + row * ROW) - window.height * 0.4;
                scroll.current?.scrollTo({ y: Math.max(0, y), animated: false });
              }}
            >
              <Appear delay={Math.min(packIndex, 3) * 90}>
                <View style={[styles.banner, { backgroundColor: accent }]}>
                  <Text style={styles.bannerName}>{localize(pack.name)}</Text>
                  <Text style={styles.bannerStars}>
                    ★ {packStars}/{pack.levelIndices.length}
                  </Text>
                </View>
              </Appear>
              <View style={[styles.path, { width, height }]}>
                {pack.levelIndices.map((index, row) => {
                  const x = width * (ZIGZAG[row % ZIGZAG.length] ?? 0.5);
                  const nextX = width * (ZIGZAG[(row + 1) % ZIGZAG.length] ?? 0.5);
                  const y = sc(row * ROW + 14);
                  const last = row === pack.levelIndices.length - 1;
                  return (
                    <View key={index}>
                      {!last &&
                        [0.3, 0.5, 0.7].map((t) => (
                          <View
                            key={t}
                            style={[
                              styles.dot,
                              index < current && styles.dotDone,
                              { left: x + (nextX - x) * t - sc(4), top: y + sc(TILE / 2 + ROW * t - 4) },
                            ]}
                          />
                        ))}
                      <View style={[styles.nodeSlot, { left: x - sc(TILE / 2), top: y }]}>
                        <Appear delay={Math.min(Math.abs(index - current), 12) * 45}>
                          <LevelNode index={index} state={stateOf(index)} onPress={() => openLevel(index)} />
                        </Appear>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = scaledStyles({
  screen: { flex: 1, backgroundColor: UI.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 12,
    zIndex: 2,
  },
  titleBox: { flex: 1, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '900', color: UI.ink },
  stars: { fontSize: 14, fontWeight: '800', color: UI.coin },
  content: { alignItems: 'center', paddingTop: 8 },
  pack: { alignItems: 'center', marginTop: 12 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  bannerName: { fontSize: 18, fontWeight: '900', color: '#ffffff' },
  bannerStars: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    backgroundColor: 'rgba(0,0,0,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  path: { position: 'relative', marginTop: 12 },
  dot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#d8ccb8' },
  dotDone: { backgroundColor: '#9fcf9d' },
  nodeSlot: { position: 'absolute', width: TILE },
  node: { width: TILE, height: TILE + DEPTH },
  tile: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: TILE,
    height: TILE,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tileEdge: { top: DEPTH },
  tileShine: {
    position: 'absolute',
    top: 5,
    left: 10,
    right: 10,
    height: 10,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  number: { fontSize: 24, fontWeight: '900' },
  mark: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  markPerfect: { backgroundColor: UI.coin },
  markDone: { backgroundColor: UI.success },
  markText: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
  avatar: { position: 'absolute', left: TILE / 2 - 13, top: -44, width: 26, alignItems: 'stretch' },
  avatarTop: { height: 7, marginLeft: 5, borderTopLeftRadius: 2, borderTopRightRadius: 2, opacity: 0.8 },
  avatarBody: { height: 40, flexDirection: 'row' },
  avatarFront: { flex: 3, borderBottomLeftRadius: 2 },
  avatarSide: { flex: 1, opacity: 0.6, borderBottomRightRadius: 2 },
});
