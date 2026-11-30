import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';

import { skinById } from '../scene/skins';
import { useProgressStore } from '../store/progressStore';
import { sc, scaledStyles } from './scale';

/** Pieces shared by the level map and the biome map. */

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
  avatar: { position: 'absolute', top: -44, width: 26, alignItems: 'stretch' },
  avatarTop: { height: 7, marginLeft: 5, borderTopLeftRadius: 2, borderTopRightRadius: 2, opacity: 0.8 },
  avatarBody: { height: 40, flexDirection: 'row' },
  avatarFront: { flex: 3, borderBottomLeftRadius: 2 },
  avatarSide: { flex: 1, opacity: 0.6, borderBottomRightRadius: 2 },
});
