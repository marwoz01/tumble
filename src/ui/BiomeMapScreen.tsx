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
import { BIOME_SECTIONS, LEVELS } from '../levels';
import { useGameStore } from '../store/gameStore';
import {
  biomeProgress,
  countStars,
  furthestOpenBiome,
  isBiomeUnlocked,
  levelsMissingToUnlock,
  openBiomeCount,
  useProgressStore,
  type BiomeProgress,
} from '../store/progressStore';
import { BIOME_LOOKS, type BiomeLook } from './biomeLook';
import { Button } from './Button';
import { UNLOCK_ALL_LEVELS } from './devFlags';
import { Appear, Avatar } from './mapParts';
import { sc, scaledStyles } from './scale';
import { STRINGS } from './strings';
import { UI } from './theme';
import { WalletPill } from './Wallet';

/** Vertical distance between biomes on the path, and its zigzag (fractions of the width). */
const ROW = 210;
const ZIGZAG = [0.32, 0.68] as const;
const TILE = 150;
/** Room above the top biome for the player's block and for the locked note under each tile. */
const PATH_TOP = 64;
const PATH_BOTTOM = 70;

/** Top of a biome tile on the path: the first biome at the bottom, the path climbs up. */
function tileTop(row: number, count: number): number {
  return PATH_TOP + (count - 1 - row) * ROW;
}

function BiomeTile({
  look,
  name,
  progress,
  locked,
  current,
  lockedNote,
  onPress,
}: {
  look: BiomeLook;
  name: string;
  progress: BiomeProgress;
  locked: boolean;
  current: boolean;
  lockedNote: string | null;
  onPress: () => void;
}) {
  const complete = progress.completed === progress.total;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled: locked }}
      disabled={locked}
      onPress={() => {
        playSound('tap');
        onPress();
      }}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <View style={[styles.tile, { backgroundColor: look.tint, borderColor: look.accent }, locked && styles.tileLocked]}>
        <Text accessible={false} style={styles.picture}>
          {look.decorations[0]}
        </Text>
        <Text style={[styles.name, { color: locked ? UI.muted : UI.ink }]}>{name}</Text>
        <View style={[styles.pill, { backgroundColor: locked ? '#bdb09b' : look.accent }]}>
          <Text style={styles.pillText}>
            {locked ? '🔒' : `${STRINGS.biomeLevels(progress.completed, progress.total)}  ★ ${progress.stars}`}
          </Text>
        </View>
        {complete && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>✓</Text>
          </View>
        )}
      </View>
      {lockedNote && <Text style={styles.lockedNote}>{lockedNote}</Text>}
      {current && <Avatar width={TILE} />}
    </Pressable>
  );
}

/** How long the unlock celebration runs before the biome counts as seen. */
const UNLOCK_MS = 1700;

/** A biome that has just opened: it pops, wiggles and shines once, with a "New biome!" badge. */
function Unlocking({ active, color, children }: { active: boolean; color: string; children: ReactNode }) {
  const [pop] = useState(() => new Animated.Value(active ? 0 : 1));
  useEffect(() => {
    if (!active) return;
    const animation = Animated.sequence([
      Animated.delay(350),
      Animated.timing(pop, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]);
    const sound = setTimeout(() => playSound('gift'), 400);
    animation.start();
    return () => {
      clearTimeout(sound);
      animation.stop();
    };
  }, [active, pop]);
  if (!active) return <>{children}</>;
  return (
    <View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            borderColor: color,
            opacity: pop.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.9, 0] }),
            transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.6] }) }],
          },
        ]}
      />
      <Animated.View
        style={{
          transform: [
            { scale: pop.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [1, 1.18, 0.96, 1] }) },
            { rotate: pop.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 1], outputRange: ['0deg', '-6deg', '6deg', '-3deg', '0deg'] }) },
          ],
        }}
      >
        {children}
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.newBadge, { backgroundColor: color, opacity: pop }]}>
        <Text style={styles.newBadgeText}>{STRINGS.newBiome}</Text>
      </Animated.View>
    </View>
  );
}

/**
 * The world map: the biomes on a path that climbs from the bottom (the first biome) to the top (the last one).
 * A biome opens once enough levels of the previous one are completed; tapping an open one shows its levels.
 */
export function BiomeMapScreen() {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const completed = useProgressStore((s) => s.completed);
  const wallet = useProgressStore((s) => s.wallet);
  const showHome = useGameStore((s) => s.showHome);
  const showBiome = useGameStore((s) => s.showBiome);
  const seenBiomes = useProgressStore((s) => s.seenBiomes);
  const markBiomesSeen = useProgressStore((s) => s.markBiomesSeen);
  const scroll = useRef<ScrollViewInstance>(null);
  const scrolled = useRef(false);
  const viewport = useRef(0);
  const content = useRef(0);

  const count = BIOME_SECTIONS.length;
  const width = Math.min(window.width, sc(440));
  const unlocked = BIOME_SECTIONS.map((_, index) => UNLOCK_ALL_LEVELS || isBiomeUnlocked(index, completed));
  const current = UNLOCK_ALL_LEVELS ? count - 1 : furthestOpenBiome(completed);
  const pathHeight = PATH_TOP + count * ROW + PATH_BOTTOM;
  const open = openBiomeCount(completed);

  // Once the celebration of newly opened biomes has played, remember them as seen.
  useEffect(() => {
    if (UNLOCK_ALL_LEVELS || open <= seenBiomes) return;
    const timer = setTimeout(() => markBiomesSeen(open), UNLOCK_MS);
    return () => clearTimeout(timer);
  }, [open, seenBiomes, markBiomesSeen]);

  /** Once both sizes are known, scroll so the current biome sits in the middle of the screen. */
  const openAtCurrent = () => {
    if (scrolled.current || viewport.current === 0 || content.current === 0) return;
    scrolled.current = true;
    const fromBottom = sc(pathHeight - tileTop(current, count) - TILE / 2) + insets.bottom;
    const top = content.current - fromBottom;
    const y = Math.min(Math.max(0, top - viewport.current / 2), Math.max(0, content.current - viewport.current));
    scroll.current?.scrollTo({ y, animated: false });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + sc(8) }]}>
        <Button label="←" accessibilityLabel={STRINGS.back} onPress={showHome} />
        <View style={styles.titleBox}>
          <Text style={styles.title}>{STRINGS.world}</Text>
          <Text style={styles.stars}>{STRINGS.stars(countStars(LEVELS, completed))}</Text>
        </View>
        <WalletPill amount={wallet} />
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom }]}
        onLayout={(event) => {
          viewport.current = event.nativeEvent.layout.height;
          openAtCurrent();
        }}
        onContentSizeChange={(_width, height) => {
          content.current = height;
          openAtCurrent();
        }}
      >
        <View style={[styles.path, { width, height: sc(pathHeight) }]}>
          {BIOME_SECTIONS.map((section, row) => {
            const look = BIOME_LOOKS[section.id];
            const x = width * (ZIGZAG[row % ZIGZAG.length] ?? 0.5);
            const nextX = width * (ZIGZAG[(row + 1) % ZIGZAG.length] ?? 0.5);
            const y = sc(tileTop(row, count));
            const locked = !unlocked[row];
            const previous = BIOME_SECTIONS[row - 1];
            const missing = levelsMissingToUnlock(row, completed);
            // Only the next biome to open says what it needs; the ones after it just stay locked.
            const lockedNote =
              locked && previous && row === current + 1 ? STRINGS.biomeLocked(missing, localize(previous.name)) : null;
            const last = row === count - 1;
            return (
              <View key={section.id}>
                {!last &&
                  [0.25, 0.42, 0.58, 0.75].map((t) => (
                    <View
                      key={t}
                      style={[
                        styles.dot,
                        unlocked[row + 1] && styles.dotOpen,
                        { left: x + (nextX - x) * t - sc(5), top: y + sc(TILE / 2 - ROW * t - 5) },
                      ]}
                    />
                  ))}
                <View style={[styles.slot, { left: x - sc(TILE / 2), top: y }]}>
                  <Appear delay={Math.min(Math.abs(row - current), 4) * 90}>
                    <Unlocking active={!UNLOCK_ALL_LEVELS && !locked && row >= seenBiomes} color={look.accent}>
                      <BiomeTile
                        look={look}
                        name={localize(section.name)}
                        progress={biomeProgress(row, completed)}
                        locked={locked}
                        current={row === current}
                        lockedNote={lockedNote}
                        onPress={() => showBiome(row)}
                      />
                    </Unlocking>
                  </Appear>
                </View>
              </View>
            );
          })}
        </View>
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
  // The world stands at the bottom of the screen when it is shorter than it, like the start of a climb.
  content: { flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center' },
  path: { position: 'relative' },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: '#d8ccb8' },
  dotOpen: { backgroundColor: '#9fcf9d' },
  slot: { position: 'absolute', width: TILE, alignItems: 'center' },
  pressed: { transform: [{ scale: 0.96 }] },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: 32,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  tileLocked: { opacity: 0.6 },
  picture: { fontSize: 46, lineHeight: 54 },
  name: { fontSize: 18, fontWeight: '900' },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  pillText: { fontSize: 13, fontWeight: '800', color: '#ffffff' },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI.success,
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  badgeText: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
  ring: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: TILE,
    height: TILE,
    borderRadius: 32,
    borderWidth: 6,
  },
  newBadge: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  newBadgeText: { color: '#ffffff', fontSize: 13, fontWeight: '900' },
  lockedNote: {
    marginTop: 8,
    width: TILE + 60,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: UI.muted,
  },
});
