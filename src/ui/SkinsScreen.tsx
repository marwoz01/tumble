import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playSound } from '../audio/audio';
import { localize } from '../i18n/language';
import { BIOMES } from '../levels/biomes';
import { SkinPreview } from '../scene/SkinPreview';
import { isSkinOwned, skinById, skinForCode, visibleSkins, type Skin } from '../scene/skins';
import { useGameStore } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';
import { sc, scaledStyles } from './scale';
import { SkinAction } from './SkinAction';
import { SkinViewer } from './SkinViewer';
import { STRINGS } from './strings';
import { CoinIcon, WalletPill } from './Wallet';

/** Taps on the title that reveal the code field. */
const SECRET_TAPS = 5;
const SECRET_TAP_WINDOW_MS = 2500;

/** The shop's colours: a deep blue backdrop, like a game store. */
const SHOP = {
  background: '#2459a0',
  header: '#1b4380',
  headerEdge: '#122f5c',
  panel: '#3a78cc',
  panelEdge: '#1f4f94',
  tabIdle: '#8fc0ff',
} as const;

/** Card colours by kind and price: blue for the cheap ones, purple, then gold; green rewards, pink secrets. */
interface Tier {
  readonly face: string;
  readonly top: string;
  readonly band: string;
  readonly edge: string;
}

const TIERS = {
  basic: { face: '#3d8ef0', top: '#5aa6ff', band: '#2a6fcc', edge: '#17448a' },
  rare: { face: '#9b59e8', top: '#b47bf5', band: '#7a3cc8', edge: '#4c1f8a' },
  epic: { face: '#f5b82e', top: '#ffd25c', band: '#d8940f', edge: '#8a5a05' },
  reward: { face: '#45b864', top: '#66d184', band: '#2f9a4c', edge: '#1c6431' },
  secret: { face: '#ec4c9b', top: '#ff72b6', band: '#c92d7b', edge: '#7e1449' },
} as const satisfies Record<string, Tier>;

function tierOf(skin: Skin): Tier {
  if (skin.secretCode !== undefined) return TIERS.secret;
  if (skin.biome !== undefined) return TIERS.reward;
  if (skin.cost >= 1000) return TIERS.epic;
  if (skin.cost >= 400) return TIERS.rare;
  return TIERS.basic;
}

type Tab = 'skins' | 'rewards';

/** A little block in the skin's colours: the front face in bands, a lighter top and a darker side. */
function BlockSwatch({ skin, dim }: { skin: Skin; dim: boolean }) {
  return (
    <View style={[styles.block, dim && styles.blockDim]}>
      <View style={styles.blockTop}>
        {skin.swatch.map((color, i) => (
          <View key={`${color}${i}`} style={[styles.band, { backgroundColor: color }]} />
        ))}
        <View style={styles.blockTopLight} />
      </View>
      <View style={styles.blockFront}>
        {skin.swatch.map((color, i) => (
          <View key={`${color}${i}`} style={[styles.band, { backgroundColor: color }]} />
        ))}
        <View style={styles.blockShine} />
        <View style={styles.blockShade} />
      </View>
    </View>
  );
}

/** What the bottom band of a card says: worn, owned, free, the price, or the biome that awards it. */
function CardPrice({ skin, owned, worn }: { skin: Skin; owned: boolean; worn: boolean }) {
  if (worn) return <Text style={styles.priceText}>✓</Text>;
  if (owned) return <Text style={styles.priceText}>{STRINGS.shopOwned}</Text>;
  const biome = BIOMES.find((b) => b.id === skin.biome);
  if (biome) return <Text style={styles.priceSmall}>🏆 {localize(biome.name)}</Text>;
  if (skin.cost === 0) return <Text style={styles.priceText}>{STRINGS.shopFree}</Text>;
  return (
    <View style={styles.priceRow}>
      <CoinIcon size={sc(20)} />
      <Text style={styles.priceText}>{skin.cost}</Text>
    </View>
  );
}

function ShopCard({
  skin,
  width,
  owned,
  worn,
  previewed,
  onPress,
}: {
  skin: Skin;
  width: number;
  owned: boolean;
  worn: boolean;
  previewed: boolean;
  onPress: () => void;
}) {
  const tier = tierOf(skin);
  const dark = tier === TIERS.epic;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={localize(skin.name)}
      accessibilityState={{ selected: previewed }}
      onPress={() => {
        playSound('tap');
        onPress();
      }}
      style={({ pressed }) => [{ width }, pressed && styles.pressed]}
    >
      <View style={[styles.card, { backgroundColor: tier.face, borderColor: previewed ? '#ffffff' : tier.edge }]}>
        <View style={[styles.cardGlow, { backgroundColor: tier.top }]} />
        <Text style={[styles.cardName, dark && styles.cardNameDark]} numberOfLines={1}>
          {localize(skin.name)}
        </Text>
        <BlockSwatch skin={skin} dim={!owned && skin.biome !== undefined} />
        <View style={[styles.cardBand, { backgroundColor: tier.band }]}>
          <CardPrice skin={skin} owned={owned} worn={worn} />
        </View>
        {worn && (
          <View style={styles.wornBadge}>
            <Text style={styles.wornBadgeText}>✓</Text>
          </View>
        )}
      </View>
    </Pressable>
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

/**
 * The skin shop: a turning preview of the chosen skin with its button (wear / buy / earn) on top, and the skins as
 * colourful cards below, in two tabs: skins for coins (and found secrets), and the biome rewards.
 */
export function SkinsScreen() {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const wallet = useProgressStore((s) => s.wallet);
  const selected = useProgressStore((s) => s.skin);
  const owned = useProgressStore((s) => s.ownedSkins);
  const showHome = useGameStore((s) => s.showHome);
  const [previewId, setPreviewId] = useState(selected);
  const [tab, setTab] = useState<Tab>(() => (skinById(selected).biome ? 'rewards' : 'skins'));
  const [viewing, setViewing] = useState(false);
  const preview = skinById(previewId);
  const secret = useSecretCode((skin) => {
    setPreviewId(skin.id);
    setTab('skins');
  });
  const skins = visibleSkins(owned);
  const shown = skins.filter((skin) => (tab === 'rewards') === (skin.biome !== undefined));
  const closeViewer = useCallback(() => setViewing(false), []);

  // Three cards across, in the width the grid gets (capped on tablets).
  const gridWidth = Math.min(window.width, sc(480)) - sc(24);
  const cardWidth = Math.floor((gridWidth - sc(10) * 2) / 3);

  // The viewer replaces the screen (one 3D canvas at a time); back in the shop, the last skin viewed stays previewed.
  if (viewing) {
    return <SkinViewer skinId={preview.id} skinIds={skins.map((s) => s.id)} onChange={setPreviewId} onClose={closeViewer} />;
  }

  const switchTab = (next: Tab) => {
    playSound('tap');
    setTab(next);
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + sc(8) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={STRINGS.back}
          onPress={() => {
            playSound('tap');
            showHome();
          }}
          hitSlop={8}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Text style={styles.backArrow}>◀</Text>
        </Pressable>
        <Pressable style={styles.titleBox} onPress={secret.tapTitle} accessibilityRole="header">
          <Text style={styles.title}>{STRINGS.skins}</Text>
        </Pressable>
        <WalletPill amount={wallet} />
      </View>

      <View style={styles.tabs}>
        {(['skins', 'rewards'] as const).map((id) => (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === id }}
            onPress={() => switchTab(id)}
            style={styles.tab}
          >
            <Text style={[styles.tabText, tab === id && styles.tabTextActive]}>
              {id === 'skins' ? STRINGS.shopSkins : STRINGS.shopRewards}
            </Text>
            {tab === id && <View style={styles.tabLine} />}
          </Pressable>
        ))}
      </View>

      {secret.open && (
        <View style={styles.codeRow}>
          <TextInput
            value={secret.code}
            onChangeText={secret.setCode}
            onSubmitEditing={secret.submit}
            placeholder={STRINGS.codePlaceholder}
            placeholderTextColor="#8fa9d6"
            autoCapitalize="characters"
            autoCorrect={false}
            autoFocus
            accessibilityLabel={STRINGS.codePlaceholder}
            style={styles.codeInput}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={STRINGS.codeConfirm} onPress={secret.submit} style={styles.codeButton}>
            <Text style={styles.codeButtonText}>{STRINGS.codeConfirm}</Text>
          </Pressable>
        </View>
      )}
      {secret.message && (
        <Text style={[styles.codeMessage, secret.message.ok && styles.codeMessageOk]}>{secret.message.text}</Text>
      )}

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + sc(24) }]}>
        <View style={[styles.panel, { width: gridWidth }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={STRINGS.viewSkin}
            onPress={() => {
              playSound('tap');
              setViewing(true);
            }}
            style={({ pressed }) => [styles.stage, pressed && styles.pressed]}
          >
            <SkinPreview skin={preview} background={SHOP.panel} />
            <View style={styles.zoom} pointerEvents="none">
              <Text style={styles.zoomText}>⤢</Text>
            </View>
          </Pressable>
          <View style={styles.previewBar}>
            <Text style={styles.previewName} testID="preview-name" numberOfLines={1}>
              {localize(preview.name)}
            </Text>
            <SkinAction skin={preview} />
          </View>
        </View>

        {tab === 'rewards' && <Text style={styles.note}>{STRINGS.biomeRewardsNote}</Text>}
        <View style={[styles.grid, { width: gridWidth }]}>
          {shown.map((skin) => (
            <ShopCard
              key={skin.id}
              skin={skin}
              width={cardWidth}
              owned={isSkinOwned(skin, owned)}
              worn={skin.id === selected}
              previewed={skin.id === preview.id}
              onPress={() => setPreviewId(skin.id)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const outlined = {
  color: '#ffffff',
  fontWeight: '900',
  textShadowColor: 'rgba(0,0,0,0.45)',
  textShadowOffset: { width: 0, height: 1.5 },
  textShadowRadius: 0.5,
} as const;

const styles = scaledStyles({
  screen: { flex: 1, backgroundColor: SHOP.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 12,
    backgroundColor: SHOP.header,
    borderBottomWidth: 3,
    borderBottomColor: SHOP.headerEdge,
  },
  backButton: {
    width: 46,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#e9eef7',
    borderWidth: 2,
    borderColor: '#9fb0cc',
    borderBottomWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { fontSize: 20, color: '#2b3a55', fontWeight: '900' },
  titleBox: { flex: 1 },
  title: { ...outlined, fontSize: 26, letterSpacing: 0.5 },
  tabs: { flexDirection: 'row', backgroundColor: SHOP.header, paddingHorizontal: 12 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabText: { fontSize: 17, fontWeight: '900', color: SHOP.tabIdle, letterSpacing: 1, textTransform: 'uppercase' },
  tabTextActive: { color: '#ffffff' },
  tabLine: { position: 'absolute', bottom: 0, left: '22%', right: '22%', height: 4, borderRadius: 2, backgroundColor: '#ffffff' },
  codeRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10, alignItems: 'center' },
  codeInput: {
    flex: 1,
    backgroundColor: SHOP.header,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: SHOP.headerEdge,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 2,
    color: '#ffffff',
  },
  codeButton: { backgroundColor: '#45b864', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 },
  codeButtonText: { ...outlined, fontSize: 16 },
  codeMessage: { textAlign: 'center', fontSize: 15, fontWeight: '800', color: '#ffb3b3', paddingTop: 8 },
  codeMessageOk: { color: '#a6f5b8' },
  content: { alignItems: 'center', paddingTop: 12, gap: 12 },
  panel: {
    backgroundColor: SHOP.panel,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: SHOP.panelEdge,
    overflow: 'hidden',
  },
  stage: { width: '100%' },
  zoom: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  zoomText: { fontSize: 20, fontWeight: '900', color: '#2b3a55' },
  previewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 12,
    backgroundColor: SHOP.panelEdge,
  },
  previewName: { ...outlined, fontSize: 22, flexShrink: 1 },
  note: { fontSize: 14, fontWeight: '800', color: '#cfe0ff', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pressed: { transform: [{ scale: 0.96 }] },
  card: {
    height: 150,
    borderRadius: 16,
    borderWidth: 3,
    alignItems: 'center',
    overflow: 'hidden',
  },
  cardGlow: { position: 'absolute', top: 0, left: 0, right: 0, height: 56, opacity: 0.8 },
  cardName: { ...outlined, fontSize: 14, marginTop: 7, paddingHorizontal: 6 },
  cardNameDark: { color: '#5a3a00', textShadowColor: 'rgba(255,255,255,0.5)' },
  cardBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  priceText: { ...outlined, fontSize: 17 },
  priceSmall: { ...outlined, fontSize: 12 },
  wornBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#45b864',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wornBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: '900' },
  block: { marginTop: 8, width: 40, alignItems: 'center' },
  blockDim: { opacity: 0.45 },
  blockTop: {
    width: 40,
    height: 12,
    flexDirection: 'row',
    overflow: 'hidden',
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: 'rgba(0,0,0,0.55)',
  },
  blockTopLight: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.35)' },
  blockFront: {
    width: 40,
    height: 52,
    flexDirection: 'row',
    overflow: 'hidden',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.55)',
  },
  blockShine: { position: 'absolute', top: 4, left: 4, width: 6, bottom: 10, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  blockShade: { position: 'absolute', top: 0, right: 0, width: 10, bottom: 0, backgroundColor: 'rgba(0,0,0,0.18)' },
  band: { flex: 1 },
});
