import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, ScrollView, View, type ScrollViewInstance } from 'react-native';

import type { BiomeId } from '../levels/biomes';
import { skinById } from '../scene/skins';
import { useProgressStore } from '../store/progressStore';
import { BIOME_ART, SHADOW_ASPECT, islandPlace, islandShadow, islandStand } from './biomeArt';
import { sc, scaledStyles } from './scale';

/** Pieces shared by the level map and the biome map. */

/**
 * A map that climbs from the bottom: content shorter than the screen stands at its bottom, and taller content opens
 * already scrolled so the spot `focus` points above the content's bottom sits mid-screen. All map heights are fixed,
 * so the spot is known before anything is drawn: the map never shows its top first and then jumps.
 */
export function ClimbingScroll({
  height,
  focus,
  bottomInset,
  children,
}: {
  /** Height of the content (points), without the bottom inset. */
  height: number;
  focus: number;
  bottomInset: number;
  children: ReactNode;
}) {
  const [viewport, setViewport] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  const total = height + bottomInset;
  const y = Math.min(Math.max(0, total - bottomInset - focus - viewport / 2), Math.max(0, total - viewport));
  return (
    <View style={styles.fill} onLayout={(event) => setViewport(event.nativeEvent.layout.height)}>
      {viewport > 0 && (
        <ScrollView
          ref={scroll}
          contentOffset={{ x: 0, y }}
          // Platforms that ignore contentOffset (the web) get the same spot right after the first layout.
          onContentSizeChange={() => {
            if (placed.current) return;
            placed.current = true;
            scroll.current?.scrollTo({ y, animated: false });
          }}
          contentContainerStyle={[styles.climb, { paddingBottom: bottomInset }]}
        >
          {children}
        </ScrollView>
      )}
    </View>
  );
}

/** Pops in after `delay` ms. */
export function Appear({ delay, children }: { delay: number; children: ReactNode }) {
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

/** The player's block standing on a map tile `width` points wide, bobbing gently. */
export function Avatar({ width }: { width: number }) {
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
      style={[styles.avatar, { left: sc(width / 2 - 13), transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }]}
    >
      <View style={[styles.avatarTop, { backgroundColor: front }]} />
      <View style={styles.avatarBody}>
        <View style={[styles.avatarFront, { backgroundColor: front }]} />
        <View style={[styles.avatarSide, { backgroundColor: side }]} />
      </View>
    </Animated.View>
  );
}

/** How far an island floats above its shadow, and how far it bobs. */
const ISLAND_LIFT = 10;
const ISLAND_BOB = 5;

/** Height of a floating island `width` points wide (unscaled), with its shadow under it. */
export function floatingIslandHeight(width: number): number {
  const shadow = width * 0.5 * SHADOW_ASPECT;
  return islandPlace(width).height + ISLAND_LIFT + shadow / 2;
}

/**
 * A biome's island, `width` points wide (unscaled), floating gently above its shadow. A faded island (a locked biome)
 * stays still. With `avatar`, the player's block stands on the island.
 */
export function FloatingIsland({ biome, width, faded = false, avatar = false }: { biome: BiomeId; width: number; faded?: boolean; avatar?: boolean }) {
  const [bob] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (faded) return;
    const swing = (toValue: number) =>
      Animated.timing(bob, { toValue, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([swing(1), swing(0)]));
    loop.start();
    return () => loop.stop();
  }, [bob, faded]);
  const island = islandPlace(sc(width));
  const stand = islandStand(biome, island.width);
  const shadowWidth = island.width * 0.5;
  const shadowHeight = shadowWidth * SHADOW_ASPECT;
  return (
    <View style={{ width: island.width, height: sc(floatingIslandHeight(width)) }} pointerEvents="none">
      <Image
        accessible={false}
        fadeDuration={0}
        source={islandShadow}
        style={{
          position: 'absolute',
          left: (island.width - shadowWidth) / 2,
          top: island.height + sc(ISLAND_LIFT) - shadowHeight / 2,
          width: shadowWidth,
          height: shadowHeight,
          opacity: faded ? 0.5 : 1,
        }}
      />
      <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -sc(ISLAND_BOB)] }) }] }}>
        <Image
          accessible={false}
          fadeDuration={0}
          source={BIOME_ART[biome].island}
          style={{ width: island.width, height: island.height, opacity: faded ? 0.42 : 1 }}
        />
        {avatar && (
          <View style={{ position: 'absolute', left: stand.x - island.width / 2, width: island.width, top: stand.y }}>
            <Avatar width={width} />
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = scaledStyles({
  fill: { flex: 1 },
  climb: { flexGrow: 1, justifyContent: 'flex-end' },
  avatar: { position: 'absolute', top: -44, width: 26, alignItems: 'stretch' },
  avatarTop: { height: 7, marginLeft: 5, borderTopLeftRadius: 2, borderTopRightRadius: 2, opacity: 0.8 },
  avatarBody: { height: 40, flexDirection: 'row' },
  avatarFront: { flex: 3, borderBottomLeftRadius: 2 },
  avatarSide: { flex: 1, opacity: 0.6, borderBottomRightRadius: 2 },
});
