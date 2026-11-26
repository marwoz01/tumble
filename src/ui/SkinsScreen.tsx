import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LEVELS } from '../levels';
import { SKINS, isSkinUnlocked, type Skin } from '../scene/skins';
import { useGameStore } from '../store/gameStore';
import { countStars, useProgressStore } from '../store/progressStore';
import { Button } from './Button';
import { STRINGS } from './strings';
import { UI } from './theme';

/** A little 2.5D block: front face plus a darker side and a lighter top. */
function Swatch({ skin, locked }: { skin: Skin; locked: boolean }) {
  return (
    <View style={[styles.swatch, locked && styles.swatchLocked]}>
      <View style={[styles.swatchTop, { backgroundColor: skin.color }]} />
      <View style={styles.swatchBody}>
        <View style={[styles.swatchFront, { backgroundColor: skin.color }]} />
        <View style={[styles.swatchSide, { backgroundColor: skin.color }]} />
      </View>
    </View>
  );
}

export function SkinsScreen() {
  const insets = useSafeAreaInsets();
  const completed = useProgressStore((s) => s.completed);
  const selected = useProgressStore((s) => s.skin);
  const setSkin = useProgressStore((s) => s.setSkin);
  const showLevels = useGameStore((s) => s.showLevels);
  const stars = countStars(LEVELS, completed);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Button label={STRINGS.back} onPress={showLevels} />
        <Text style={styles.title}>{STRINGS.skins}</Text>
        <Text style={styles.stars}>{STRINGS.stars(stars)}</Text>
      </View>
      <ScrollView contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 24 }]}>
        {SKINS.map((skin) => {
          const unlocked = isSkinUnlocked(skin, stars);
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
  title: { flex: 1, textAlign: 'center', fontSize: 22, fontWeight: '800', color: UI.ink },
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
  swatchFront: { flex: 3, borderBottomLeftRadius: 3 },
  swatchSide: { flex: 1, opacity: 0.55, borderBottomRightRadius: 3 },
  name: { fontSize: 15, fontWeight: '700', color: UI.ink },
  lockedText: { color: UI.muted },
  cost: { fontSize: 14, fontWeight: '700', color: UI.coin },
  costActive: { color: UI.accent },
});
