import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LEVELS } from '../levels';
import { isSkinUnlocked, skinForCode, visibleSkins, type Skin } from '../scene/skins';
import { useGameStore } from '../store/gameStore';
import { countStars, useProgressStore } from '../store/progressStore';
import { Button } from './Button';
import { STRINGS } from './strings';
import { UI } from './theme';

/** Leopard spots for the swatch: [left %, top %, size]. */
const SPOTS: readonly (readonly [number, number, number])[] = [
  [10, 6, 9], [52, 14, 7], [28, 30, 10], [64, 40, 8], [8, 52, 8], [40, 58, 9], [70, 72, 7], [20, 80, 9], [50, 86, 6],
];

/** Taps on the title that reveal the code field. */
const SECRET_TAPS = 5;
const SECRET_TAP_WINDOW_MS = 2500;

/** A little 2.5D block: front face plus a darker side and a lighter top. */
function Swatch({ skin, locked }: { skin: Skin; locked: boolean }) {
  return (
    <View style={[styles.swatch, locked && styles.swatchLocked]}>
      <View style={[styles.swatchTop, { backgroundColor: skin.color }]} />
      <View style={styles.swatchBody}>
        <View style={[styles.swatchFront, { backgroundColor: skin.color }]}>
          {skin.pattern === 'leopard' &&
            SPOTS.map(([left, top, size]) => (
              <View
                key={`${left},${top}`}
                style={[styles.spot, { left: `${left}%`, top: `${top}%`, width: size, height: size * 0.8 }]}
              />
            ))}
        </View>
        <View style={[styles.swatchSide, { backgroundColor: skin.color }]} />
      </View>
    </View>
  );
}

/** Hidden code field: tap the title a few times quickly to show it. */
function useSecretCode() {
  const unlockSecret = useProgressStore((s) => s.unlockSecret);
  const setSkin = useProgressStore((s) => s.setSkin);
  const taps = useRef<number[]>([]);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const tapTitle = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < SECRET_TAP_WINDOW_MS), now];
    if (taps.current.length >= SECRET_TAPS) {
      taps.current = [];
      setOpen(true);
      setMessage(null);
    }
  };
  const submit = () => {
    const skin = skinForCode(code);
    if (!skin) {
      setMessage({ text: STRINGS.codeWrong, ok: false });
      return;
    }
    unlockSecret(skin.id);
    setSkin(skin.id);
    setMessage({ text: STRINGS.codeUnlocked(skin.name), ok: true });
    setCode('');
    setOpen(false);
  };
  return { open, code, setCode, message, tapTitle, submit };
}

export function SkinsScreen() {
  const insets = useSafeAreaInsets();
  const completed = useProgressStore((s) => s.completed);
  const selected = useProgressStore((s) => s.skin);
  const setSkin = useProgressStore((s) => s.setSkin);
  const showLevels = useGameStore((s) => s.showLevels);
  const secrets = useProgressStore((s) => s.secrets);
  const stars = countStars(LEVELS, completed);
  const secret = useSecretCode();

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Button label={STRINGS.back} onPress={showLevels} />
        <Pressable style={styles.titleBox} onPress={secret.tapTitle} accessibilityRole="header">
          <Text style={styles.title}>{STRINGS.skins}</Text>
        </Pressable>
        <Text style={styles.stars}>{STRINGS.stars(stars)}</Text>
      </View>
      {secret.open && (
        <View style={styles.codeRow}>
          <TextInput
            value={secret.code}
            onChangeText={secret.setCode}
            onSubmitEditing={secret.submit}
            placeholder={STRINGS.codePlaceholder}
            placeholderTextColor={UI.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            accessibilityLabel={STRINGS.codePlaceholder}
            style={styles.codeInput}
          />
          <Button label={STRINGS.codeConfirm} variant="primary" onPress={secret.submit} />
        </View>
      )}
      {secret.message && (
        <Text style={[styles.codeMessage, secret.message.ok && styles.codeMessageOk]}>{secret.message.text}</Text>
      )}
      <ScrollView contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 24 }]}>
        {visibleSkins(secrets).map((skin) => {
          const unlocked = isSkinUnlocked(skin, stars, secrets);
          const active = skin.id === selected;
          return (
            <Pressable
              key={skin.id}
              accessibilityRole="button"
              accessibilityLabel={skin.name}
              accessibilityState={{ disabled: !unlocked, selected: active }}
              disabled={!unlocked}
              onPress={() => setSkin(skin.id)}
              style={({ pressed }) => [styles.card, active && styles.cardActive, pressed && styles.pressed]}
            >
              <Swatch skin={skin} locked={!unlocked} />
              <Text style={[styles.name, !unlocked && styles.lockedText]}>{skin.name}</Text>
              <Text style={[styles.cost, active && styles.costActive]}>
                {active ? '✓' : unlocked ? ' ' : STRINGS.skinCost(skin.cost)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: UI.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, gap: 12 },
  titleBox: { flex: 1 },
  title: { textAlign: 'center', fontSize: 22, fontWeight: '800', color: UI.ink },
  codeRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 8, alignItems: 'center' },
  codeInput: {
    flex: 1,
    backgroundColor: UI.card,
    borderRadius: UI.radius,
    borderWidth: 1,
    borderColor: '#e2d8c8',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 2,
    color: UI.ink,
  },
  codeMessage: { textAlign: 'center', fontSize: 15, fontWeight: '700', color: UI.accent, paddingBottom: 8 },
  codeMessageOk: { color: UI.success },
  stars: { minWidth: 72, textAlign: 'right', fontSize: 18, fontWeight: '800', color: UI.coin },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  card: {
    width: 150,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: UI.radius,
    backgroundColor: UI.card,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 6,
  },
  cardActive: { borderColor: UI.accent },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  swatch: { width: 56, height: 92, marginBottom: 4 },
  swatchLocked: { opacity: 0.25 },
  swatchTop: { height: 14, marginLeft: 8, borderTopLeftRadius: 3, borderTopRightRadius: 3, opacity: 0.75 },
  swatchBody: { flex: 1, flexDirection: 'row' },
  swatchFront: { flex: 3, borderBottomLeftRadius: 3, overflow: 'hidden' },
  spot: { position: 'absolute', borderRadius: 6, borderWidth: 2, borderColor: '#2e1e14', backgroundColor: '#c4802c' },
  swatchSide: { flex: 1, opacity: 0.55, borderBottomRightRadius: 3 },
  name: { fontSize: 15, fontWeight: '700', color: UI.ink },
  lockedText: { color: UI.muted },
  cost: { fontSize: 14, fontWeight: '700', color: UI.coin },
  costActive: { color: UI.accent },
});
