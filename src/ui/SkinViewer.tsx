import { useEffect, useMemo } from 'react';
import { BackHandler, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { localize } from '../i18n/language';
import { SkinViewerScene } from '../scene/SkinViewerScene';
import { createSpin, dragSpin, neighbourSkin, releaseSpin } from '../scene/skinViewerMotion';
import { skinById } from '../scene/skins';
import { Button } from './Button';
import { ChunkyButton } from './ChunkyButton';
import { sc, scaledStyles } from './scale';
import { SkinAction } from './SkinAction';
import { STRINGS } from './strings';
import { UI } from './theme';

/**
 * A skin up close: the block fills the screen and turns under the finger (a flick keeps it spinning).
 * Arrows at the bottom go through the skins; "Back" (or Android back) returns to the skins screen.
 */
export function SkinViewer({
  skinId,
  skinIds,
  onChange,
  onClose,
}: {
  skinId: string;
  /** The skins to go through with the arrows, in the order of the skins screen. */
  skinIds: readonly string[];
  onChange: (id: string) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const skin = skinById(skinId);
  // One spin for the viewer's life: switching skins keeps the angle the player turned to.
  const spin = useMemo(() => createSpin(), []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  const turn = usePanGesture({
    minDistance: 2,
    maxPointers: 1,
    runOnJS: true,
    onUpdate: (event) => dragSpin(spin, event.changeX, event.changeY),
    onDeactivate: (event) => releaseSpin(spin, event.canceled ? 0 : event.velocityX),
  });

  const step = (by: number) => onChange(neighbourSkin(skinIds, skinId, by));
  const position = Math.max(0, skinIds.indexOf(skinId)) + 1;

  return (
    <View style={styles.screen}>
      <GestureDetector gesture={turn}>
        <View style={styles.stage} collapsable={false} testID="skin-stage">
          <SkinViewerScene skin={skin} spin={spin} />
        </View>
      </GestureDetector>

      <View style={[styles.top, { paddingTop: insets.top + sc(8) }]} pointerEvents="box-none">
        <Button label={`←  ${STRINGS.skins}`} accessibilityLabel={STRINGS.back} onPress={onClose} />
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + sc(20) }]}>
        <Text style={styles.hint}>{STRINGS.dragToTurn}</Text>
        <View style={styles.row}>
          <ChunkyButton shape="round" label="◀" accessibilityLabel={STRINGS.previousSkin} onPress={() => step(-1)} />
          <View style={styles.titleBox}>
            <Text style={styles.name} numberOfLines={1} testID="viewer-name">
              {localize(skin.name)}
            </Text>
            <Text style={styles.count}>
              {position}/{skinIds.length}
            </Text>
          </View>
          <ChunkyButton shape="round" label="▶" accessibilityLabel={STRINGS.nextSkin} onPress={() => step(1)} />
        </View>
        <SkinAction skin={skin} />
      </View>
    </View>
  );
}

const styles = scaledStyles({
  screen: { flex: 1, backgroundColor: UI.background },
  // The block turns in the space above the controls, so they never cover it.
  stage: { flex: 1 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', paddingHorizontal: 16 },
  bottom: { alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 8 },
  hint: { fontSize: 13, fontWeight: '700', color: UI.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, alignSelf: 'stretch', justifyContent: 'space-between' },
  titleBox: { flex: 1, alignItems: 'center' },
  name: { fontSize: 26, fontWeight: '900', color: UI.ink },
  count: { fontSize: 13, fontWeight: '700', color: UI.muted },
});
