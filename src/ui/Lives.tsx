import { useEffect, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { formatCountdown, livesAt, msToNextLife, type Lives } from '../store/lives';
import { useProgressStore } from '../store/progressStore';
import { sc, scaledStyles } from './scale';
import { STRINGS } from './strings';
import { UI } from './theme';

/** The current time, ticking every second while `active` (for countdowns). */
export function useNow(active = true): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [active]);
  return now;
}

/** Lives as they are now, with the countdown to the next one; re-renders every second while lives are refilling. */
export function useLives(): { lives: Lives; count: number; nextIn: number | null } {
  const stored = useProgressStore((s) => s.lives);
  const refilling = stored.since !== null;
  const now = useNow(refilling);
  const lives = livesAt(stored, now);
  return { lives, count: lives.count, nextIn: msToNextLife(stored, now) };
}

/** A glossy red heart drawn with views (a turned square and two circles), with an optional number on it. */
export function HeartIcon({ size = sc(30), value }: { size?: number; value?: number | string }) {
  const lobe = size * 0.56;
  const square = size * 0.56;
  const outline = Math.max(1.5, size * 0.06);
  const part = { backgroundColor: '#ef3b4f', borderColor: '#7d0f1d', borderWidth: outline };
  return (
    <View style={{ width: size, height: size * 0.92 }}>
      <View
        style={[
          part,
          styles.absolute,
          { width: square, height: square, left: (size - square) / 2, top: size * 0.3, transform: [{ rotate: '45deg' }], borderRadius: size * 0.06 },
        ]}
      />
      <View style={[part, styles.absolute, { width: lobe, height: lobe, borderRadius: lobe, left: size * 0.02, top: size * 0.02 }]} />
      <View style={[part, styles.absolute, { width: lobe, height: lobe, borderRadius: lobe, right: size * 0.02, top: size * 0.02 }]} />
      {/* Covers the outlines where the three parts overlap. */}
      <View style={[styles.absolute, styles.fill, { width: size * 0.5, height: size * 0.42, left: size * 0.25, top: size * 0.2, borderRadius: size * 0.2 }]} />
      <View style={[styles.absolute, styles.shine, { width: size * 0.18, height: size * 0.12, left: size * 0.16, top: size * 0.14, borderRadius: size }]} />
      {value !== undefined && (
        <View style={[styles.absolute, styles.center, { width: size, height: size * 0.8 }]}>
          <Text style={[styles.value, { fontSize: size * 0.5 }]}>{value}</Text>
        </View>
      )}
    </View>
  );
}

/**
 * Lives in a pill like the wallet: the heart with the count on it, then "Full" or the countdown to the next life.
 * The heart pops when a life is lost or comes back.
 */
export function LivesPill({ compact = false, timer = true }: { compact?: boolean; timer?: boolean }) {
  const { count, nextIn } = useLives();
  const [scale] = useState(() => new Animated.Value(1));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    scale.setValue(1.35);
    Animated.spring(scale, { toValue: 1, friction: 4, tension: 200, useNativeDriver: true }).start();
  }, [count, scale]);
  const label = nextIn === null ? STRINGS.livesFull : formatCountdown(nextIn);
  return (
    <View
      style={[styles.pill, compact && styles.pillCompact]}
      testID="lives"
      accessible
      accessibilityLabel={STRINGS.livesLabel(count, nextIn === null ? null : formatCountdown(nextIn))}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <HeartIcon size={sc(compact ? 24 : 26)} value={count} />
      </Animated.View>
      {timer && (!compact || nextIn !== null) && <Text style={[styles.label, compact && styles.labelCompact]}>{label}</Text>}
    </View>
  );
}

const styles = scaledStyles({
  absolute: { position: 'absolute' },
  fill: { backgroundColor: '#ef3b4f' },
  shine: { backgroundColor: 'rgba(255,255,255,0.75)', transform: [{ rotate: '-30deg' }] },
  center: { alignItems: 'center', justifyContent: 'center' },
  value: {
    fontWeight: '900',
    color: '#ffffff',
    textShadowColor: 'rgba(90,0,10,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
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
  pillCompact: { paddingRight: 8, gap: 4 },
  label: { fontSize: 15, fontWeight: '800', color: UI.ink, fontVariant: ['tabular-nums'], minWidth: 44 },
  labelCompact: { fontSize: 13, minWidth: 0 },
});
