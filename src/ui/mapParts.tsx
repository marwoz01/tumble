import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, ScrollView, View, type ScrollViewInstance } from 'react-native';

import { skinById } from '../scene/skins';
import { useProgressStore } from '../store/progressStore';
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

const styles = scaledStyles({
  fill: { flex: 1 },
  climb: { flexGrow: 1, justifyContent: 'flex-end' },
  avatar: { position: 'absolute', top: -44, width: 26, alignItems: 'stretch' },
  avatarTop: { height: 7, marginLeft: 5, borderTopLeftRadius: 2, borderTopRightRadius: 2, opacity: 0.8 },
  avatarBody: { height: 40, flexDirection: 'row' },
  avatarFront: { flex: 3, borderBottomLeftRadius: 2 },
  avatarSide: { flex: 1, opacity: 0.6, borderBottomRightRadius: 2 },
});
