import { useEffect, useRef, useState } from 'react';
import { Animated, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { sc, scaledStyles } from './scale';
import { UI } from './theme';

/** A small gold coin drawn with views: rim, face and a shine. */
export function CoinIcon({ size = sc(22) }: { size?: number }) {
  return (
    <View style={[styles.coin, { width: size, height: size, borderRadius: size / 2, borderWidth: Math.max(2, size * 0.12) }]}>
      <View style={[styles.coinInner, { width: size * 0.42, height: size * 0.42, borderRadius: size }]} />
      <View style={[styles.coinShine, { width: size * 0.22, height: size * 0.12, top: size * 0.14, left: size * 0.2 }]} />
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
      <CoinIcon />
      <Text style={styles.amount}>{amount}</Text>
    </Animated.View>
  );
}

const styles = scaledStyles({
  coin: {
    backgroundColor: '#f2c23a',
    borderColor: '#c98d12',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinInner: { backgroundColor: '#ffd95e', borderWidth: 1.5, borderColor: '#d9a21e' },
  coinShine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: UI.card,
    borderRadius: 999,
    paddingLeft: 5,
    paddingRight: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#e8d9b8',
  },
  amount: { fontSize: 16, fontWeight: '800', color: UI.ink, fontVariant: ['tabular-nums'], minWidth: 24 },
});
