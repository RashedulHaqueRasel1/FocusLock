import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { InstalledApp } from '../modules/focus-lock';
import { colors, radius } from './theme';
import { AppIcon, Button } from './ui';

/** Full screen list of installed apps with a search box and tick boxes. */
export function AppPicker({
  visible,
  apps,
  selected,
  insets,
  onToggle,
  onClose,
}: {
  visible: boolean;
  apps: InstalledApp[];
  selected: string[];
  insets: { top: number; bottom: number };
  onToggle: (packageName: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [wasVisible, setWasVisible] = useState(visible);
  const [pinned, setPinned] = useState(selected);

  // Start fresh each time the list opens (adjusting state while rendering, as React recommends).
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setQuery('');
      setPinned(selected);
    }
  }

  // Apps that were ticked when the list opened go first, so rows do not jump while ticking.
  const ordered = [...apps].sort(
    (a, b) => Number(pinned.includes(b.packageName)) - Number(pinned.includes(a.packageName)),
  );
  const search = query.trim().toLowerCase();
  const shown = ordered.filter((app) => app.label.toLowerCase().includes(search));
  const count = apps.filter((app) => selected.includes(app.packageName)).length;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={[styles.screen, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }]}>
        <View>
          <Text style={styles.title}>Choose apps</Text>
          <Text style={styles.hint}>Selected apps stay locked during a focus session</Text>
        </View>
        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search apps"
          placeholderTextColor={colors.muted}
          autoCorrect={false}
        />
        <FlatList
          data={shown}
          extraData={selected}
          keyExtractor={(app) => app.packageName}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No apps found</Text>}
          renderItem={({ item }) => {
            const on = selected.includes(item.packageName);
            return (
              <Pressable
                style={[styles.row, on && styles.rowOn]}
                onPress={() => onToggle(item.packageName)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
              >
                <AppIcon app={item} />
                <Text style={styles.label} numberOfLines={1}>
                  {item.label}
                </Text>
                <View style={[styles.box, on && styles.boxOn]}>
                  {on && <View style={styles.tick} />}
                </View>
              </Pressable>
            );
          }}
        />
        <Button label={`Done · ${count} selected`} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, gap: 14 },
  title: { color: colors.text, fontSize: 24, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 13, marginTop: 2 },
  search: {
    color: colors.text,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.medium,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
  },
  list: { gap: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: radius.medium,
    // A starting colour keeps the rounded corners when the row is ticked.
    backgroundColor: colors.bg,
  },
  rowOn: { backgroundColor: colors.surface },
  label: { flex: 1, color: colors.text, fontSize: 16 },
  box: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primaryStrong, borderColor: colors.primaryStrong },
  tick: {
    width: 7,
    height: 12,
    borderColor: '#FFFFFF',
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: '45deg' }],
    marginTop: -3,
  },
  empty: { color: colors.muted, textAlign: 'center', padding: 24 },
});
