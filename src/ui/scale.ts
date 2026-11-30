import { Dimensions, StyleSheet } from 'react-native';

/**
 * Tablets: the interface is laid out for a phone, then scaled up so it fills a big screen
 * instead of floating small in the middle. Phones (shorter side under 600 pt) keep exactly 1.
 */
export function computeUiScale(width: number, height: number): number {
  if (Math.min(width, height) < 600) return 1;
  const scale = Math.min(width / 430, height / 880);
  return Math.round(Math.min(1.8, Math.max(1, scale)) * 100) / 100;
}

const WINDOW = Dimensions.get('window');

/**
 * Read once at startup: the game is portrait only and iPads run it full screen (no split view),
 * so the window does not change size while it runs.
 */
export const UI_SCALE = computeUiScale(WINDOW.width, WINDOW.height);

/** A layout length (points) scaled for the device. */
export function sc(points: number): number {
  return points * UI_SCALE;
}

/** Style keys holding lengths that grow with the interface (border widths stay thin). */
const LENGTH_KEYS = new Set([
  'fontSize', 'lineHeight', 'letterSpacing',
  'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight',
  'top', 'bottom', 'left', 'right',
  'padding', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'paddingHorizontal', 'paddingVertical',
  'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical',
  'gap', 'rowGap', 'columnGap',
  'borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius',
  'shadowRadius', 'textShadowRadius',
]);
const OFFSET_KEYS = new Set(['shadowOffset', 'textShadowOffset']);

function scaleValue(key: string, value: unknown, scale: number): unknown {
  if (typeof value === 'number' && LENGTH_KEYS.has(key)) return value * scale;
  if (OFFSET_KEYS.has(key) && typeof value === 'object' && value !== null) {
    const { width = 0, height = 0 } = value as { width?: number; height?: number };
    return { width: width * scale, height: height * scale };
  }
  return value;
}

/** Scales every length in a set of named styles (percentages and colours are left alone). */
export function scaleStyles<T extends object>(styles: T, scale: number): T {
  if (scale === 1) return styles;
  const out: Record<string, Record<string, unknown>> = {};
  for (const [name, style] of Object.entries(styles) as [string, Record<string, unknown>][]) {
    const scaled: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(style)) scaled[key] = scaleValue(key, value, scale);
    out[name] = scaled;
  }
  return out as T;
}

/** What `StyleSheet.create` accepts (its own type name is internal to React Native). */
type NamedStyles = Parameters<typeof StyleSheet.create>[0];

/** `StyleSheet.create` for the interface: the same styles, scaled up on tablets. */
export function scaledStyles<S extends NamedStyles>(styles: S & NamedStyles): Readonly<S> {
  return StyleSheet.create(scaleStyles(styles, UI_SCALE));
}
