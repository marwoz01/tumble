import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playSound } from '../audio/audio';
import { localize } from '../i18n/language';
import { SkinPreview } from '../scene/SkinPreview';
import { isSkinOwned, skinById, skinForCode, visibleSkins, type Skin } from '../scene/skins';
import { useGameStore } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';
import { sc, scaledStyles } from './scale';
import { Button } from './Button';
import { SkinAction } from './SkinAction';
import { SkinViewer } from './SkinViewer';
import { STRINGS } from './strings';
import { UI } from './theme';
import { WalletPill } from './Wallet';

/** Taps on the title that reveal the code field. */
const SECRET_TAPS = 5;
const SECRET_TAP_WINDOW_MS = 2500;

/** A flat swatch: the skin's colours as bands on a little block. */
function Swatch({ skin, dim }: { skin: Skin; dim: boolean }) {
  return (
    <View style={[styles.swatch, dim && styles.swatchDim]}>
      {skin.swatch.map((color, i) => (
        <View key={`${color}${i}`} style={[styles.band, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

/** Hidden code field: tap the title a few times quickly to show it. */
function useSecretCode(onUnlock: (skin: Skin) => void) {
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
    onUnlock(skin);
    playSound('gift');
    setMessage({ text: STRINGS.codeUnlocked(localize(skin.name)), ok: true });
    setCode('');
    setOpen(false);
  };
  return { open, code, setCode, message, tapTitle, submit };
}

export function SkinsScreen() {
  const insets = useSafeAreaInsets();
  const wallet = useProgressStore((s) => s.wallet);
  const selected = useProgressStore((s) => s.skin);
  const owned = useProgressStore((s) => s.ownedSkins);
  const showHome = useGameStore((s) => s.showHome);
  const [previewId, setPreviewId] = useState(selected);
  const [viewing, setViewing] = useState(false);
  const preview = skinById(previewId);
  const secret = useSecretCode((skin) => setPreviewId(skin.id));
  const skins = visibleSkins(owned);
  const closeViewer = useCallback(() => setViewing(false), []);

  // The viewer replaces the screen (one 3D canvas at a time); back in the shop, the last skin viewed stays previewed.
  if (viewing) {
    return <SkinViewer skinId={preview.id} skinIds={skins.map((s) => s.id)} onChange={setPreviewId} onClose={closeViewer} />;
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + sc(8) }]}>
        <Button label={STRINGS.back} onPress={showHome} />
        <Pressable style={styles.titleBox} onPress={secret.tapTitle} accessibilityRole="header">
          <Text style={styles.title}>{STRINGS.skins}</Text>
        </Pressable>
        <WalletPill amount={wallet} />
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

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={STRINGS.viewSkin}
        onPress={() => {
          playSound('tap');
          setViewing(true);
        }}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <SkinPreview skin={preview} />
        <View style={styles.zoom} pointerEvents="none">
          <Text style={styles.zoomText}>⤢</Text>
        </View>
      </Pressable>
      <View style={styles.previewBar}>
        <Text style={styles.previewName} testID="preview-name">
          {localize(preview.name)}
        </Text>
        <SkinAction skin={preview} />
      </View>

      <ScrollView contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + sc(24) }]}>
        {skins.map((skin) => {
          const has = isSkinOwned(skin, owned);
          const active = skin.id === selected;
          return (
            <Pressable
              key={skin.id}
              accessibilityRole="button"
              accessibilityLabel={localize(skin.name)}
              onPress={() => setPreviewId(skin.id)}
              style={({ pressed }) => [
                styles.card,
                skin.id === preview.id && styles.cardPreviewed,
                pressed && styles.pressed,
              ]}
            >
              <Swatch skin={skin} dim={!has} />
              <Text style={[styles.name, !has && styles.lockedText]} numberOfLines={1}>
                {localize(skin.name)}
              </Text>
              <Text style={[styles.cost, active && styles.costActive]}>
                {active ? '✓' : has ? ' ' : skin.biome ? '🏆' : STRINGS.skinCost(skin.cost)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = scaledStyles({
  screen: { flex: 1, backgroundColor: UI.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8, gap: 12 },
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
  previewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12,
  },
  previewName: { fontSize: 22, fontWeight: '800', color: UI.ink, flexShrink: 1 },
  zoom: {
    position: 'absolute',
    right: 16,
    bottom: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: '#e2d8c8',
  },
  zoomText: { fontSize: 20, fontWeight: '900', color: UI.ink },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  card: {
    width: 100,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: UI.radius,
    backgroundColor: UI.card,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 4,
  },
  cardPreviewed: { borderColor: UI.accent },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  swatch: { width: 36, height: 60, borderRadius: 6, overflow: 'hidden', flexDirection: 'row', marginBottom: 4 },
  swatchDim: { opacity: 0.35 },
  band: { flex: 1 },
  name: { fontSize: 13, fontWeight: '700', color: UI.ink },
  lockedText: { color: UI.muted },
  cost: { fontSize: 13, fontWeight: '700', color: UI.coin },
  costActive: { color: UI.accent },
});
