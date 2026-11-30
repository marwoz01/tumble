import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { playSound } from '../audio/audio';
import { sc, scaledStyles } from './scale';
import { UI } from './theme';

const DEPTH = 6;

/**
 * A chunky, game-like button: a coloured top resting on a darker edge, which it presses down into.
 * `shape="round"` makes a square icon button with a caption under it.
 */
export function ChunkyButton({
  label,
  caption,
  onPress,
  color = UI.accent,
  edge = '#a8402b',
  ink = '#ffffff',
  shape = 'pill',
  badge = false,
  accessibilityLabel,
  style,
}: {
  label: string;
  caption?: string;
  onPress: () => void;
  color?: string;
  edge?: string;
  ink?: string;
  shape?: 'pill' | 'round';
  /** A red dot in the corner (something is waiting). */
  badge?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const round = shape === 'round';
  return (
    <View style={[styles.wrap, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? caption ?? label}
        onPress={() => {
          playSound('tap');
          onPress();
        }}
        hitSlop={6}
      >
        {({ pressed }) => (
          <View style={[round ? styles.roundBox : styles.pillBox]}>
            <View style={[round ? styles.round : styles.pill, styles.edge, { backgroundColor: edge }]} />
            <View
              style={[
                round ? styles.round : styles.pill,
                styles.face,
                { backgroundColor: color, transform: [{ translateY: pressed ? sc(DEPTH - 1) : 0 }] },
              ]}
            >
              <View style={[styles.shine, round && styles.shineRound]} />
              <Text style={[round ? styles.icon : styles.label, { color: ink }]}>{label}</Text>
            </View>
            {badge && <View style={styles.badge} pointerEvents="none" />}
          </View>
        )}
      </Pressable>
      {caption && <Text style={styles.caption}>{caption}</Text>}
    </View>
  );
}

const styles = scaledStyles({
  wrap: { alignItems: 'center', gap: 6 },
  pillBox: { height: 68 + DEPTH, minWidth: 240 },
  roundBox: { width: 64, height: 64 + DEPTH },
  pill: { height: 68, borderRadius: 34, paddingHorizontal: 34, alignItems: 'center', justifyContent: 'center' },
  round: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  edge: { position: 'absolute', top: DEPTH, left: 0, right: 0 },
  face: { overflow: 'hidden' },
  shine: {
    position: 'absolute',
    top: 6,
    left: 18,
    right: 18,
    height: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  shineRound: { left: 10, right: 10, top: 5, height: 10 },
  label: { fontSize: 26, fontWeight: '900', letterSpacing: 0.5 },
  icon: { fontSize: 28 },
  caption: { fontSize: 13, fontWeight: '800', color: UI.ink },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#e8412c',
    borderWidth: 2.5,
    borderColor: '#fff',
  },
});
