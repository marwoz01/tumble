import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Switch, Text, View } from 'react-native';

import { ads, useAdsStore } from '../store/ads';
import { useSettingsStore } from '../store/settingsStore';
import { scaledStyles } from './scale';
import { Button } from './Button';
import { STRINGS } from './strings';
import { UI } from './theme';

type Key = 'sound' | 'music' | 'haptics';

function Row({ label, settingKey }: { label: string; settingKey: Key }) {
  const value = useSettingsStore((s) => s[settingKey]);
  const toggle = useSettingsStore((s) => s.toggle);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Switch
        value={value}
        onValueChange={() => toggle(settingKey)}
        accessibilityLabel={label}
        trackColor={{ false: UI.locked, true: UI.success }}
        thumbColor="#ffffff"
      />
    </View>
  );
}

/** Sound, music and vibration switches, and the ad privacy choices where the law asks for them. */
export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const privacyOptions = useAdsStore((s) => s.privacyOptions);
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 7, tension: 90, useNativeDriver: true }).start();
  }, [enter]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.backdrop, { opacity: enter }]} />
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.card,
            { opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] },
          ]}
        >
          <Text style={styles.title}>{STRINGS.settings}</Text>
          <Row label={STRINGS.soundEffects} settingKey="sound" />
          <Row label={STRINGS.music} settingKey="music" />
          <Row label={STRINGS.vibration} settingKey="haptics" />
          {privacyOptions && (
            <View style={styles.actions}>
              <Button label={STRINGS.adPrivacy} onPress={() => void ads().showPrivacyOptions()} />
            </View>
          )}
          <View style={styles.actions}>
            <Button label={STRINGS.close} variant="primary" onPress={onClose} />
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = scaledStyles({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(46, 39, 35, 0.45)',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: UI.card,
    borderRadius: 24,
    padding: 22,
    gap: 10,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  title: { fontSize: 22, fontWeight: '800', color: UI.ink, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  label: { fontSize: 17, fontWeight: '600', color: UI.ink },
  actions: { alignItems: 'center', marginTop: 8 },
});
