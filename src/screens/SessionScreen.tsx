import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { FocusStatus, InstalledApp } from '../../modules/focus-lock';
import { formatClockTime, formatCountdown } from '../format';
import { colors, radius } from '../theme';
import { AppIcon, Button, Dial, LockGlyph } from '../ui';

/** Shown while a session runs. There is deliberately no way to stop it from here. */
export function SessionScreen({
  status,
  chosen,
  onFixAccessibility,
}: {
  status: FocusStatus;
  chosen: InstalledApp[];
  onFixAccessibility: () => void;
}) {
  const progress = status.totalMs > 0 ? status.remainingMs / status.totalMs : 1;
  // Worked out once, when the screen appears.
  const [endsAt] = useState(() => formatClockTime(new Date(Date.now() + status.remainingMs)));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.pill}>
        <LockGlyph color={colors.primary} scale={0.65} />
        <Text style={styles.pillText}>SESSION ACTIVE</Text>
      </View>

      <Dial size={290} progress={progress}>
        <Text style={styles.countdown}>{formatCountdown(status.remainingMs)}</Text>
        <Text style={styles.muted}>Ends at {endsAt}</Text>
      </Dial>

      <Text style={styles.message}>One task. Full attention.</Text>

      {chosen.length > 0 && (
        <View style={styles.locked}>
          <Text style={styles.muted}>Locked right now</Text>
          <View style={styles.icons}>
            {chosen.map((app) => (
              <AppIcon key={app.packageName} app={app} size={40} />
            ))}
          </View>
        </View>
      )}

      {!status.serviceRunning && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>App locking is not working. Turn Accessibility off and on again.</Text>
          <Button label="Open Accessibility settings" onPress={onFixAccessibility} />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 28 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  pillText: { color: colors.text, fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  countdown: { color: colors.text, fontSize: 58, fontWeight: '700', fontVariant: ['tabular-nums'] },
  muted: { color: colors.muted, fontSize: 13 },
  message: { color: colors.text, fontSize: 16, textAlign: 'center' },
  locked: { alignItems: 'center', gap: 12 },
  icons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  warning: {
    alignSelf: 'stretch',
    gap: 12,
    borderColor: colors.warn,
    borderWidth: 1,
    borderRadius: radius.medium,
    padding: 16,
  },
  warningText: { color: colors.warn, fontSize: 14, textAlign: 'center' },
});
