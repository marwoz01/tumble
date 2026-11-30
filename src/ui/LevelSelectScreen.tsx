import { useRef } from 'react';
import {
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
import { biomeProgress, isLevelOpen, useProgressStore } from '../store/progressStore';
import { sc, scaledStyles } from './scale';
import { Button } from './Button';
import { UNLOCK_ALL_LEVELS } from './devFlags';
import { STRINGS } from './strings';
import { UI } from './theme';
import { WalletPill } from './Wallet';
import { Appear, Avatar } from './mapParts';
import { BIOME_LOOKS } from './biomeLook';

/** Vertical distance between levels on the path, and the path's sideways zigzag (fractions of the width). */
const ROW = 96;
const ZIGZAG = [0.5, 0.74, 0.5, 0.26] as const;
const TILE = 66;
const DEPTH = 10;
/** Room above the top level of a biome for the player's block standing on it. */
const PATH_TOP = 48;
const PATH_BOTTOM = 24;
const BANNER_HEIGHT = 48;
const SECTION_PADDING = 16;
const CONTENT_TOP = 8;
/** Size of the pictures beside the path. */
const DECORATION = 34;
/** Where the picture goes for a level at each zigzag position: the other side of the path. */
const DECORATION_X = [[0.12, 0.88], [0.2, 0.2], [0.88, 0.12], [0.8, 0.8]] as const;

/** Height of one biome's stretch of the map: path with its levels, then the entrance banner. */
function sectionHeight(levels: number): number {
  return SECTION_PADDING + PATH_TOP + levels * ROW + PATH_BOTTOM + BANNER_HEIGHT + SECTION_PADDING;
}

/** Top of a level's tile within its path: level 0 at the bottom, the path climbs up. */
function nodeTop(row: number, levels: number): number {
  return PATH_TOP + (levels - 1 - row) * ROW;
}

type NodeState = 'perfect' | 'done' | 'current' | 'open' | 'locked';

const NODE_COLORS: Readonly<Record<NodeState, { face: string; edge: string; ink: string }>> = {
  perfect: { face: '#f2c440', edge: '#b8861a', ink: '#5a3d00' },
  done: { face: '#7cc07a', edge: '#4c8a4a', ink: '#ffffff' },
  current: { face: UI.accent, edge: '#a8402b', ink: '#ffffff' },
  open: { face: '#f3e9d6', edge: '#cdbd9f', ink: UI.ink },
  locked: { face: '#ddd3c3', edge: '#bdb09b', ink: '#a39684' },
};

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
          {state === 'current' && <Avatar width={TILE} />}
        </View>
      )}
    </Pressable>
  );
}

/**
 * The level map of one biome: a winding path that climbs from the entrance banner at the bottom, in the biome's tint
 * with its pictures beside the path. It opens at the level the player is on.
 */
export function LevelSelectScreen() {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const completed = useProgressStore((s) => s.completed);
  const wallet = useProgressStore((s) => s.wallet);
  const biomeIndex = useGameStore((s) => s.biomeIndex);
  const openLevel = useGameStore((s) => s.openLevel);
  const showBiomes = useGameStore((s) => s.showBiomes);
  const section = BIOME_SECTIONS[biomeIndex] ?? BIOME_SECTIONS[0];
  const scroll = useRef<ScrollViewInstance>(null);
  const scrolled = useRef(false);
  const viewport = useRef(0);
  const content = useRef(0);
  if (!section) return null;

  const look = BIOME_LOOKS[section.id];
  const indices = section.levelIndices;
  const count = indices.length;
  const width = Math.min(window.width, sc(440));
  const firstOpen = indices.find((index) => {
    const level = LEVELS[index];
    return level !== undefined && completed[level.id] === undefined;
  });
  const current = firstOpen ?? indices[count - 1] ?? 0;
  const progress = biomeProgress(biomeIndex, completed);

  const stateOf = (index: number): NodeState => {
    const level = LEVELS[index];
    const done = level ? completed[level.id] : undefined;
    if (level && done) return done.bestMoves <= level.minMoves ? 'perfect' : 'done';
    if (index === current) return 'current';
    return UNLOCK_ALL_LEVELS || isLevelOpen(index, completed) ? 'open' : 'locked';
  };

  /** Once both sizes are known, scroll so the current level sits in the middle of the screen. */
  const openAtCurrent = () => {
    if (scrolled.current || viewport.current === 0 || content.current === 0) return;
    scrolled.current = true;
    const row = Math.max(0, indices.indexOf(current));
    // The section sits at the bottom of the content: measure from there.
    const fromBottom = sc(sectionHeight(count) - SECTION_PADDING - nodeTop(row, count) - TILE / 2) + insets.bottom;
    const top = content.current - fromBottom;
    const y = Math.min(Math.max(0, top - viewport.current / 2), Math.max(0, content.current - viewport.current));
    scroll.current?.scrollTo({ y, animated: false });
  };

  return (
    <View style={[styles.screen, { backgroundColor: look.tint }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + sc(8) }]}>
        <Button label="←" accessibilityLabel={STRINGS.back} onPress={showBiomes} />
        <View style={styles.titleBox}>
          <Text style={styles.title}>{localize(section.name)}</Text>
          <Text style={styles.stars}>{STRINGS.stars(progress.stars)}</Text>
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
        <View style={[styles.section, { height: sc(sectionHeight(count)) }]}>
          <View style={[styles.path, { width, height: sc(PATH_TOP + count * ROW + PATH_BOTTOM) }]}>
            {indices.map((index, row) => {
              const zig = row % ZIGZAG.length;
              const x = width * (ZIGZAG[zig] ?? 0.5);
              const nextX = width * (ZIGZAG[(row + 1) % ZIGZAG.length] ?? 0.5);
              const y = sc(nodeTop(row, count));
              const last = row === count - 1;
              const side = DECORATION_X[zig]?.[row % 2] ?? 0.12;
              const picture = look.decorations[(row + biomeIndex) % look.decorations.length];
              return (
                <View key={index}>
                  {picture && (
                    <Text
                      accessible={false}
                      style={[
                        styles.decoration,
                        {
                          left: width * side - sc((DECORATION + 8) / 2),
                          top: y + sc(TILE / 2 - DECORATION / 2 + (row % 3) * 6 - 6),
                        },
                      ]}
                    >
                      {picture}
                    </Text>
                  )}
                  {!last &&
                    [0.3, 0.5, 0.7].map((t) => (
                      <View
                        key={t}
                        style={[
                          styles.dot,
                          index < current && styles.dotDone,
                          { left: x + (nextX - x) * t - sc(4), top: y + sc(TILE / 2 - ROW * t - 4) },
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
          <View style={[styles.banner, { backgroundColor: look.accent }]}>
            <Text style={styles.bannerName}>{localize(section.name)}</Text>
            <Text style={styles.bannerStars}>
              {progress.completed}/{progress.total}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = scaledStyles({
  screen: { flex: 1 },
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
  // A biome shorter than the screen stands at the bottom, like the start of a climb.
  content: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: CONTENT_TOP },
  section: { alignItems: 'center', paddingVertical: SECTION_PADDING },
  banner: {
    height: BANNER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 22,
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
  path: { position: 'relative' },
  decoration: {
    position: 'absolute',
    fontSize: DECORATION,
    lineHeight: DECORATION + 6,
    width: DECORATION + 8,
    textAlign: 'center',
  },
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
});
