import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from './theme';
import { Button, Card, LockGlyph, SectionTitle } from './ui';

// Every statement here has to stay true: the app has no internet permission, backup is
// switched off, it holds no storage permission and its device admin has no policies.
export const PROMISES = [
  {
    title: 'We collect nothing',
    detail: 'No account, no sign-up, no ads and no tracking. We never receive any information about you.',
  },
  {
    title: 'Nothing leaves your phone',
    detail: 'Focus Lock has no internet permission, so it cannot send anything anywhere.',
  },
  {
    title: 'Your data is never deleted',
    detail: 'It does not delete or change your photos, files, messages, contacts or accounts, and it cannot erase your phone.',
  },
  {
    title: 'Stored only on this device',
    detail: 'Your app list, focus history and badges stay in the app’s private storage. Uninstalling the app removes them.',
  },
];

const PERMISSIONS = [
  {
    name: 'Accessibility',
    use: 'Checks which app or website is open, so locked ones can be closed. What you see or type is never saved.',
  },
  { name: 'Usage access', use: 'Adds up the time spent in each app for your dashboard.' },
  { name: 'Device admin', use: 'Only stops the app being uninstalled during a session. It has no other powers.' },
  { name: 'Battery and autostart', use: 'Keeps the lock running in the background and after a restart.' },
];

export function PrivacySheet({
  visible,
  insets,
  onClose,
}: {
  visible: boolean;
  insets: { top: number; bottom: number };
  onClose: () => void;
}) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + 12 }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <View style={styles.shield}>
              <LockGlyph color={colors.good} scale={1.6} />
            </View>
            <Text style={styles.title}>Your privacy comes first</Text>
            <Text style={styles.lead}>Focus Lock is built to help you focus, not to watch you.</Text>
          </View>

          <Card>
            {PROMISES.map((promise) => (
              <View key={promise.title} style={styles.row}>
                <View style={styles.check}>
                  <Text style={styles.checkText}>✓</Text>
                </View>
                <View style={styles.grow}>
                  <Text style={styles.name}>{promise.title}</Text>
                  <Text style={styles.detail}>{promise.detail}</Text>
                </View>
              </View>
            ))}
          </Card>

          <Card>
            <SectionTitle title="Why each permission is needed" />
            {PERMISSIONS.map((permission) => (
              <View key={permission.name}>
                <Text style={styles.name}>{permission.name}</Text>
                <Text style={styles.detail}>{permission.use}</Text>
              </View>
            ))}
            <Text style={styles.detail}>You can turn any of them off in your phone’s settings after a session ends.</Text>
          </Card>
        </ScrollView>
        <View style={styles.footer}>
          <Button label="Got it" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 16 },
  hero: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  shield: {
    width: 96,
    height: 96,
    borderRadius: radius.large + 8,
    backgroundColor: '#0F2B26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.text, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  lead: { color: colors.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  row: { flexDirection: 'row', gap: 14 },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#0F2B26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { color: colors.good, fontSize: 15, fontWeight: '800' },
  grow: { flex: 1 },
  name: { color: colors.text, fontSize: 15, fontWeight: '600', marginBottom: 3 },
  detail: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  footer: { paddingHorizontal: 16, paddingTop: 8 },
});
