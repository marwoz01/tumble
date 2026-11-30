import { Pressable, Text } from 'react-native';

import { playSound } from '../audio/audio';
import { scaledStyles } from './scale';
import { UI } from './theme';

interface Props {
  readonly label: string;
  /** What screen readers announce; defaults to the label (set it for icon-only buttons). */
  readonly accessibilityLabel?: string;
  readonly onPress: () => void;
  readonly variant?: 'primary' | 'secondary';
  readonly disabled?: boolean;
}

export function Button({ label, accessibilityLabel, onPress, variant = 'secondary', disabled = false }: Props) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={() => {
        playSound('tap');
        onPress();
      }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.label, primary && styles.primaryLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = scaledStyles({
  base: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: UI.radius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: UI.accent },
  secondary: { backgroundColor: UI.card, borderWidth: 1, borderColor: '#e2d8c8' },
  pressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
  disabled: { opacity: 0.4 },
  label: { fontSize: 16, fontWeight: '600', color: UI.ink },
  primaryLabel: { color: UI.accentInk },
});
