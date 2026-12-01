import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playSound } from '../audio/audio';
import { localize } from '../i18n/language';
import { BIOME_SECTIONS, LEVELS } from '../levels';
import type { BiomeId } from '../levels/biomes';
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
import { WORLD_ISLAND_WIDTH, islandPlace } from './biomeArt';
import { BIOME_LOOKS, type BiomeLook } from './biomeLook';
import { Button } from './Button';
import { Appear, ClimbingScroll, FloatingIsland } from './mapParts';
import { sc, scaledStyles } from './scale';
import { STRINGS } from './strings';
import { UI } from './theme';
import { WalletPill } from './Wallet';
import { LivesPill } from './Lives';

/** Vertical distance between biomes on the path, and its zigzag (fractions of the width). */
const ROW = 190;
const ZIGZAG = [0.27, 0.73] as const;
/** Width of a biome's island: two side by side fit across a phone. */
const ISLAND = WORLD_ISLAND_WIDTH;
/** Where the middle of an island lands in its picture: the path runs from island to island through it. */
const MIDDLE = islandPlace(ISLAND).anchorY;
/** Room above the top biome for its "New biome!" badge, and below the bottom one for its name. */
const PATH_TOP = 30;
const PATH_BOTTOM = 76;

/** Top of a biome's island on the path: the first biome at the bottom, the path climbs up. */
function tileTop(row: number, count: number): number {
  return PATH_TOP + (count - 1 - row) * ROW;
}

function BiomeTile({
  biome,
  look,
  name,
  progress,
  locked,
  current,
  lockedNote,
  onPress,
}: {
  biome: BiomeId;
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
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <FloatingIsland biome={biome} width={ISLAND} faded={locked} avatar={current} />
      {complete && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>✓</Text>
        </View>
      )}
      <Text style={[styles.name, { color: locked ? UI.muted : UI.ink }]}>{name}</Text>
      <View style={[styles.pill, { backgroundColor: locked ? '#bdb09b' : look.accent }]}>
        <Text style={styles.pillText}>
          {locked ? '🔒' : `${STRINGS.biomeLevels(progress.completed, progress.total)}  ★ ${progress.stars}`}
        </Text>
      </View>
      {lockedNote && <Text style={styles.lockedNote}>{lockedNote}</Text>}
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

  const count = BIOME_SECTIONS.length;
  const width = Math.min(window.width, sc(440));
  const unlocked = BIOME_SECTIONS.map((_, index) => isBiomeUnlocked(index, completed));
  const current = furthestOpenBiome(completed);
  const pathHeight = PATH_TOP + count * ROW + PATH_BOTTOM;
  const open = openBiomeCount(completed);

  // Once the celebration of newly opened biomes has played, remember them as seen.
  useEffect(() => {
    if (open <= seenBiomes) return;
    const timer = setTimeout(() => markBiomesSeen(open), UNLOCK_MS);
    return () => clearTimeout(timer);
  }, [open, seenBiomes, markBiomesSeen]);

  // The map opens at the biome the player is climbing, measured from the bottom where the climb starts.
  const focus = sc(pathHeight - tileTop(current, count) - MIDDLE);

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, { paddingTop: insets.top + sc(8) }]}>
        <Button label="←" accessibilityLabel={STRINGS.back} onPress={showHome} />
        <View style={styles.titleBox}>
          <Text style={styles.title}>{STRINGS.world}</Text>
          <Text style={styles.stars}>{STRINGS.stars(countStars(LEVELS, completed))}</Text>
        </View>
        <View style={styles.counters}>
          <LivesPill compact />
          <WalletPill amount={wallet} />
        </View>
      </View>

      <ClimbingScroll height={sc(pathHeight)} focus={focus} bottomInset={insets.bottom}>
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
                        { left: x + (nextX - x) * t - sc(5), top: y + sc(MIDDLE - ROW * t - 5) },
                      ]}
                    />
                  ))}
                <View style={[styles.slot, { left: x - sc(ISLAND / 2), top: y }]}>
                  <Appear delay={row * 110}>
                    <Unlocking active={!locked && row >= seenBiomes} color={look.accent}>
                      <BiomeTile
                        biome={section.id}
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
      </ClimbingScroll>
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
  counters: { alignItems: 'flex-end', gap: 6 },
  title: { fontSize: 22, fontWeight: '900', color: UI.ink },
  stars: { fontSize: 14, fontWeight: '800', color: UI.coin },
  path: { position: 'relative', alignSelf: 'center' },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: '#d8ccb8' },
  dotOpen: { backgroundColor: '#9fcf9d' },
  slot: { position: 'absolute', width: ISLAND, alignItems: 'center' },
  pressed: { transform: [{ scale: 0.96 }] },
  tile: { width: ISLAND, alignItems: 'center' },
  name: { fontSize: 18, fontWeight: '900', marginTop: 2 },
  pill: { marginTop: 4, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  pillText: { fontSize: 13, fontWeight: '800', color: '#ffffff' },
  badge: {
    position: 'absolute',
    top: MIDDLE - 66,
    right: 22,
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
  // A circle around the island's middle.
  ring: {
    position: 'absolute',
    top: MIDDLE - ISLAND * 0.42,
    left: ISLAND * 0.08,
    width: ISLAND * 0.84,
    height: ISLAND * 0.84,
    borderRadius: ISLAND * 0.42,
    borderWidth: 6,
  },
  newBadge: {
    position: 'absolute',
    top: MIDDLE - 84,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  newBadgeText: { color: '#ffffff', fontSize: 13, fontWeight: '900' },
  lockedNote: {
    marginTop: 6,
    width: ISLAND - 8,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: UI.muted,
  },
});
