import { useEffect, useRef, useState } from 'react';
import { Animated, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { sc, scaledStyles } from './scale';
import { UI } from './theme';

/**
 * A chunky gold coin drawn with views: dark outline, a thick rim that is darker at the bottom (so it reads as a
 * disc with depth), a raised face with a stamped ring, and a glossy shine.
 */
export function CoinIcon({ size = sc(22) }: { size?: number }) {
  const outline = Math.max(1.5, size * 0.07);
  const face = size * 0.66;
  return (
    <View style={[styles.coin, { width: size, height: size, borderRadius: size / 2, borderWidth: outline }]}>
      {/* The lower half of the rim in shade. */}
      <View style={[styles.rimShade, { height: size / 2, borderBottomLeftRadius: size, borderBottomRightRadius: size }]} />
      <View
        style={[
          styles.face,
          { width: face, height: face, borderRadius: face / 2, borderWidth: Math.max(1, size * 0.05), marginTop: -size * 0.04 },
        ]}
      >
        <View style={[styles.stamp, { width: face * 0.36, height: face * 0.52, borderRadius: face * 0.14 }]} />
      </View>
      <View
        style={[
          styles.shine,
          { width: size * 0.3, height: size * 0.14, top: size * 0.12, left: size * 0.18, borderRadius: size * 0.1 },
        ]}
      />
      <View style={[styles.glint, { width: size * 0.1, height: size * 0.1, borderRadius: size, top: size * 0.3, left: size * 0.14 }]} />
    </View>
  );
}

/** The wallet: coin icon and amount; the amount pops whenever it changes. */
export function WalletPill({
  amount,
  style,
  onLayout,
}: {
  amount: number;
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    scale.setValue(1.25);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 200, useNativeDriver: true }).start();
  }, [amount, scale]);
  return (
    <Animated.View style={[styles.pill, style, { transform: [{ scale }] }]} onLayout={onLayout} testID="wallet">
      <CoinIcon size={sc(24)} />
      <Text style={styles.amount}>{amount}</Text>
    </Animated.View>
  );
}

const styles = scaledStyles({
  coin: {
    backgroundColor: '#f4b622',
    borderColor: '#7a4705',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rimShade: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#dc8f0e' },
  face: { backgroundColor: '#ffd84d', borderColor: '#d1880c', alignItems: 'center', justifyContent: 'center' },
  stamp: { borderWidth: 2, borderColor: 'rgba(209,136,12,0.75)' },
  shine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.85)', transform: [{ rotate: '-30deg' }] },
  glint: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.7)' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UI.card,
    borderRadius: 999,
    paddingLeft: 4,
    paddingRight: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#e8d9b8',
  },
  amount: { fontSize: 16, fontWeight: '800', color: UI.ink, fontVariant: ['tabular-nums'], minWidth: 24 },
});
