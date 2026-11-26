import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { version } from '../../package.json';
import FocusLock, { type FocusStatus, type SetupStep } from '../../modules/focus-lock';
import { run } from '../errors';
import { PrivacySheet, PROMISES } from '../PrivacySheet';
import { colors } from '../theme';
import { Card, ConfirmSheet, Header, ProgressBar, SectionTitle } from '../ui';

export function SettingsScreen({
  status,
  insets,
  onChanged,
}: {
  status: FocusStatus;
  insets: { top: number; bottom: number };
  onChanged: () => void;
}) {
  const [removing, setRemoving] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const confirmed = (step: SetupStep) => status.confirmedSteps.includes(step);
  const autostartDone = status.autostartAllowed === true || confirmed('autostart');
  const batteryDone = status.batteryUnrestricted || confirmed('battery');

  const steps = [
    status.serviceRunning,
    status.adminEnabled,
    status.usageAccess,
    batteryDone,
    ...(status.hasAutostartSetting ? [autostartDone] : []),
  ];
  const complete = steps.filter(Boolean).length;

  const markDone = (step: SetupStep) => () => {
    run(() => FocusLock.confirmSetupStep(step))();
    onChanged();
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <Header title="Settings" subtitle="Permissions and preferences" />

        <Card>
          <SectionTitle title={complete === steps.length ? 'You’re all set' : 'Setup progress'} />
          <ProgressBar
            progress={complete / steps.length}
            color={complete === steps.length ? colors.good : colors.primary}
          />
          <Text style={styles.hint}>
            {complete} of {steps.length} complete
          </Text>
        </Card>

        <Card>
          <SectionTitle title="Required for locking" />
          <Step
            label="Accessibility"
            hint={
              status.accessibilityEnabled && !status.serviceRunning
                ? 'Enabled but not running. Turn it off and on again.'
                : 'Closes locked apps. Find Focus Lock under installed or downloaded apps.'
            }
            done={status.serviceRunning}
            onPress={run(() => FocusLock.openAccessibilitySettings())}
          />
          <Step
            label="Device admin"
            hint="Prevents uninstalling during a session"
            done={status.adminEnabled}
            onPress={run(() => FocusLock.requestDeviceAdmin())}
          />
        </Card>

        <Card>
          <SectionTitle title="Screen time" />
          <Step
            label="Usage access"
            hint="Shows how long you spend in each app"
            done={status.usageAccess}
            onPress={run(() => FocusLock.openUsageAccessSettings())}
          />
        </Card>

        <Card>
          <SectionTitle title="Keep the lock running" />
          {status.hasAutostartSetting && (
            <Step
              label="Autostart"
              hint={`Lets the lock resume after your ${status.brand} phone restarts`}
              done={autostartDone}
              doneLabel={status.autostartAllowed ? 'On' : 'Done'}
              onPress={run(() => FocusLock.openAutostartSettings())}
              onMarkDone={markDone('autostart')}
            />
          )}
          <Step
            label="Unrestricted battery"
            hint="Stops the system from closing the app in the background"
            done={batteryDone}
            doneLabel={status.batteryUnrestricted ? 'On' : 'Done'}
            onPress={run(() => FocusLock.requestUnrestrictedBattery())}
            onMarkDone={markDone('battery')}
          />
        </Card>

        {(!status.accessibilityEnabled || !status.usageAccess) && (
          <Card>
            <SectionTitle
              title="Permission greyed out?"
              action="App info"
              onAction={run(() => FocusLock.openAppSettings())}
            />
            <Text style={styles.hint}>Open app info, tap ⋮ and choose “Allow restricted settings”.</Text>
          </Card>
        )}

        <Card>
          <SectionTitle title="Privacy and trust" action="Learn more" onAction={() => setPrivacyOpen(true)} />
          {PROMISES.map((promise) => (
            <View key={promise.title} style={styles.promise}>
              <Text style={styles.promiseCheck}>✓</Text>
              <Text style={styles.promiseText}>{promise.title}</Text>
            </View>
          ))}
        </Card>

        {status.adminEnabled && (
          <Pressable onPress={() => setRemoving(true)} accessibilityRole="button">
            <Text style={styles.danger}>Uninstall Focus Lock</Text>
          </Pressable>
        )}

        <Text style={styles.version}>Focus Lock · Version {version}</Text>
      </ScrollView>

      <PrivacySheet visible={privacyOpen} insets={insets} onClose={() => setPrivacyOpen(false)} />

      <ConfirmSheet
        visible={removing}
        title="Turn off device admin?"
        message="You will then be able to uninstall the app."
        confirmLabel="Turn off"
        bottomInset={insets.bottom}
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          setRemoving(false);
          run(() => FocusLock.removeDeviceAdmin())();
          onChanged();
        }}
      />
    </>
  );
}

/** One setup row. `onMarkDone` is for settings the phone may not let the app read. */
function Step({
  label,
  hint,
  done,
  doneLabel = 'On',
  onPress,
  onMarkDone,
}: {
  label: string;
  hint: string;
  done: boolean;
  doneLabel?: string;
  onPress: () => void;
  onMarkDone?: () => void;
}) {
  return (
    <View style={styles.step}>
      <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
        <View style={styles.grow}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.hint}>{hint}</Text>
        </View>
        <Text style={[styles.badge, done ? styles.badgeOn : styles.badgeOff]}>
          {done ? `✓ ${doneLabel}` : 'Turn on'}
        </Text>
      </Pressable>
      {!done && onMarkDone && (
        <Pressable onPress={onMarkDone} hitSlop={8} accessibilityRole="button">
          <Text style={styles.markDone}>Already turned on? Mark as done</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  step: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  grow: { flex: 1, gap: 3 },
  label: { color: colors.text, fontSize: 15, fontWeight: '600' },
  hint: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  badge: {
    borderRadius: 14,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 12,
    fontWeight: '700',
  },
  badgeOn: { color: colors.good, backgroundColor: '#0F2B26' },
  badgeOff: { color: '#FFFFFF', backgroundColor: colors.primaryStrong },
  markDone: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  promise: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promiseCheck: { color: colors.good, fontSize: 15, fontWeight: '800' },
  promiseText: { color: colors.text, fontSize: 14 },
  danger: { color: colors.danger, fontSize: 14, textAlign: 'center', padding: 12 },
  version: { color: colors.muted, fontSize: 11, textAlign: 'center' },
});
