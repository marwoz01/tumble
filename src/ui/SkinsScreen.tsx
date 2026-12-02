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
import { Button } from './Button';
import { SkinAction } from './SkinAction';
import { SkinViewer } from './SkinViewer';
import { STRINGS } from './strings';
import { UI } from './theme';
import { CoinIcon, WalletPill } from './Wallet';

/** Taps on the title that reveal the code field. */
const SECRET_TAPS = 5;
const SECRET_TAP_WINDOW_MS = 2500;

/** Card borders like the rest of the game. */
const EDGE = '#e2d8c8';

/**
 * A card's rank colour, from the game's own palette: teal for the cheap skins, the skins-button violet, then the
 * gift-button gold; meadow green for biome rewards, the block's terracotta for secrets.
 */
interface Tier {
  /** The band under the name and the price band. */
  readonly band: string;
  /** The card's chunky bottom edge. */
  readonly edge: string;
  /** Text on the band. */
  readonly ink: string;
}

const TIERS = {
  basic: { band: '#d5ebe7', edge: '#8cc4bb', ink: '#2c6f67' },
  rare: { band: '#e6e0f7', edge: '#a99ae0', ink: '#5e4aa3' },
  epic: { band: '#fbecc8', edge: '#e0b45c', ink: '#9a6a0c' },
  reward: { band: '#e1eed3', edge: '#9cc47a', ink: '#4c7a2a' },
  secret: { band: '#f6ddd5', edge: '#e0927d', ink: '#a8402b' },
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
function CardPrice({ skin, owned, worn, ink }: { skin: Skin; owned: boolean; worn: boolean; ink: string }) {
  const text = [styles.priceText, { color: ink }];
  if (worn) return <Text style={text}>✓</Text>;
  if (owned) return <Text style={text}>{STRINGS.shopOwned}</Text>;
  const biome = BIOMES.find((b) => b.id === skin.biome);
  if (biome) return <Text style={[styles.priceSmall, { color: ink }]}>🏆 {localize(biome.name)}</Text>;
  if (skin.cost === 0) return <Text style={text}>{STRINGS.shopFree}</Text>;
  return (
    <View style={styles.priceRow}>
      <CoinIcon size={sc(18)} />
      <Text style={[styles.priceText, styles.priceCoins]}>{skin.cost}</Text>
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
      {/* The chunky edge is a layer under the card, so the card keeps one even border with round corners. */}
      <View style={[styles.cardEdge, { backgroundColor: previewed ? UI.accent : tier.edge }]} />
      <View style={[styles.card, { borderColor: previewed ? UI.accent : EDGE }]}>
        <View style={[styles.cardTop, { backgroundColor: tier.band }]}>
          <Text style={styles.cardName} numberOfLines={1}>
            {localize(skin.name)}
          </Text>
        </View>
        <BlockSwatch skin={skin} dim={!owned && skin.biome !== undefined} />
        <View style={[styles.cardBand, { backgroundColor: tier.band }]}>
          <CardPrice skin={skin} owned={owned} worn={worn} ink={tier.ink} />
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
 * cards below, in two tabs: skins for coins (and found secrets), and the biome rewards.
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

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + sc(8) }]}>
        <Button label={STRINGS.back} onPress={showHome} />
        <Pressable style={styles.titleBox} onPress={secret.tapTitle} accessibilityRole="header">
          <Text style={styles.title}>{STRINGS.skins}</Text>
        </Pressable>
        <WalletPill amount={wallet} />
      </View>

      <View style={styles.tabs}>
        {(['skins', 'rewards'] as const).map((id) => {
          const active = tab === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                playSound('tap');
                setTab(id);
              }}
              style={[styles.tab, active && styles.tabActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {id === 'skins' ? STRINGS.shopSkins : STRINGS.shopRewards}
              </Text>
            </Pressable>
          );
        })}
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

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + sc(24) }]}>
        <View style={[styles.panel, { width: gridWidth }]}>
          <View style={styles.stage}>
            <SkinPreview skin={preview} />
            {/* Above the 3D view, which takes touches for itself on phones: a tap anywhere opens the viewer. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={STRINGS.viewSkin}
              onPress={() => {
                playSound('tap');
                setViewing(true);
              }}
              style={styles.stageTap}
            >
              {({ pressed }) => (
                <View style={[styles.zoom, pressed && styles.zoomPressed]}>
                  <Text style={styles.zoomText}>⤢</Text>
                </View>
              )}
            </Pressable>
          </View>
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

const styles = scaledStyles({
  screen: { flex: 1, backgroundColor: UI.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8, gap: 12 },
  titleBox: { flex: 1 },
  title: { textAlign: 'center', fontSize: 22, fontWeight: '800', color: UI.ink },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 4,
    padding: 4,
    gap: 4,
    borderRadius: UI.radius,
    backgroundColor: '#e4d9c6',
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: UI.radius - 4 },
  tabActive: {
    backgroundColor: UI.card,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tabText: { fontSize: 16, fontWeight: '800', color: UI.muted },
  tabTextActive: { color: UI.accent },
  codeRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 8, alignItems: 'center' },
  codeInput: {
    flex: 1,
    backgroundColor: UI.card,
    borderRadius: UI.radius,
    borderWidth: 1,
    borderColor: EDGE,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 2,
    color: UI.ink,
  },
  codeMessage: { textAlign: 'center', fontSize: 15, fontWeight: '700', color: UI.accent, paddingTop: 8 },
  codeMessageOk: { color: UI.success },
  content: { alignItems: 'center', paddingTop: 10, gap: 12 },
  panel: {
    backgroundColor: UI.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: EDGE,
    overflow: 'hidden',
  },
  stage: { width: '100%' },
  stageTap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  zoomPressed: { transform: [{ scale: 0.9 }], backgroundColor: UI.background },
  zoom: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: EDGE,
  },
  zoomText: { fontSize: 20, fontWeight: '900', color: UI.ink },
  previewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: EDGE,
  },
  previewName: { fontSize: 22, fontWeight: '800', color: UI.ink, flexShrink: 1 },
  note: { fontSize: 14, fontWeight: '700', color: UI.muted, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.96 }] },
  cardEdge: { position: 'absolute', left: 0, right: 0, top: 4, height: 150, borderRadius: UI.radius },
  card: {
    height: 150,
    marginBottom: 4,
    borderRadius: UI.radius,
    borderWidth: 2,
    backgroundColor: UI.card,
    alignItems: 'center',
    overflow: 'hidden',
  },
  cardTop: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 5 },
  cardName: { fontSize: 13, fontWeight: '800', color: UI.ink, paddingHorizontal: 6 },
  cardBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  priceText: { fontSize: 15, fontWeight: '900' },
  priceCoins: { color: UI.coin },
  priceSmall: { fontSize: 11, fontWeight: '800' },
  wornBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: UI.success,
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wornBadgeText: { color: '#ffffff', fontSize: 10, fontWeight: '900' },
  block: { marginTop: 10, width: 38, alignItems: 'center' },
  blockDim: { opacity: 0.4 },
  blockTop: {
    width: 38,
    height: 11,
    flexDirection: 'row',
    overflow: 'hidden',
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderColor: 'rgba(46,39,35,0.35)',
  },
  blockTopLight: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.35)' },
  blockFront: {
    width: 38,
    height: 50,
    flexDirection: 'row',
    overflow: 'hidden',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(46,39,35,0.35)',
  },
  blockShine: { position: 'absolute', top: 4, left: 4, width: 5, bottom: 10, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' },
  blockShade: { position: 'absolute', top: 0, right: 0, width: 9, bottom: 0, backgroundColor: 'rgba(0,0,0,0.15)' },
  band: { flex: 1 },
});
