import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from './theme';

export type Tab = 'focus' | 'dashboard' | 'awards' | 'setup';

// Icons are drawn by scripts/make-icons.ps1.
const TABS = [
  { id: 'focus', label: 'Focus', icon: require('../assets/tabs/focus.png') },
  { id: 'dashboard', label: 'Dashboard', icon: require('../assets/tabs/dashboard.png') },
  { id: 'awards', label: 'Awards', icon: require('../assets/tabs/awards.png') },
  { id: 'setup', label: 'Settings', icon: require('../assets/tabs/settings.png') },
] as const;

/** Flat bottom bar. The selected tab is shown by colour alone. */
export function TabBar({
  tab,
  bottomInset,
  onChange,
}: {
  tab: Tab;
  bottomInset: number;
  onChange: (tab: Tab) => void;
}) {
  return (
    <View style={[styles.bar, { paddingBottom: bottomInset + 6 }]}>
      {TABS.map(({ id, label, icon }) => {
        const on = tab === id;
        const color = on ? colors.primary : colors.muted;
        return (
          <Pressable
            key={id}
            style={styles.item}
            onPress={() => onChange(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Image source={icon} style={[styles.icon, { tintColor: color }]} />
            <Text style={[styles.label, { color }]} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 48 },
  icon: { width: 22, height: 22 },
  label: { fontSize: 11, fontWeight: '500' },
});
