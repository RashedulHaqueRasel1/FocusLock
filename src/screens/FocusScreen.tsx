import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { DayReport, InstalledApp } from '../../modules/focus-lock';
import { formatDuration, greeting, today as todayLabel } from '../format';
import { colors, radius } from '../theme';
import { AppIcon, Button, Card, ConfirmSheet, Dial, Header, SectionTitle, Stat } from '../ui';

const PRESETS = [2, 5, 25, 60, 120];
const MIN_MINUTES = 2;
const MAX_MINUTES = 240;
const STEP = 5;
/** Minutes shown as a full dial. */
const DIAL_FULL = 120;

export function FocusScreen({
  minutes,
  onMinutes,
  chosen,
  loadingApps,
  ready,
  day,
  usageAccess,
  bottomInset,
  onEditApps,
  onOpenSetup,
  onStart,
}: {
  minutes: string;
  onMinutes: (value: string) => void;
  chosen: InstalledApp[];
  loadingApps: boolean;
  ready: boolean;
  day?: DayReport;
  usageAccess: boolean;
  bottomInset: number;
  onEditApps: () => void;
  onOpenSetup: () => void;
  onStart: (minutes: number) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const welcome = greeting();
  const duration = Number(minutes);
  const valid = Number.isInteger(duration) && duration >= MIN_MINUTES && duration <= MAX_MINUTES;

  // One minute at a time up to five minutes, then in multiples of five.
  const step = (direction: 1 | -1) => {
    const current = valid ? duration : STEP;
    let next: number;
    if (direction > 0) {
      next = current < STEP ? current + 1 : Math.floor(current / STEP + 1) * STEP;
    } else {
      next = current <= STEP ? current - 1 : Math.ceil(current / STEP - 1) * STEP;
    }
    onMinutes(String(Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, next))));
  };

  const screenTime = day?.apps.reduce((sum, app) => sum + app.ms, 0) ?? 0;
  const attempts = Object.values(day?.attempts ?? {}).reduce((sum, count) => sum + count, 0);

  const startLabel = !ready
    ? 'Complete setup to start'
    : chosen.length === 0
      ? 'Choose apps to lock'
      : !valid
        ? `Enter ${MIN_MINUTES}–${MAX_MINUTES} minutes`
        : 'Start focus session';

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Header title={welcome.title} subtitle={todayLabel()} />
          <Text style={styles.welcome}>{welcome.message}</Text>
        </View>

        {!ready && (
          <Pressable style={styles.banner} onPress={onOpenSetup} accessibilityRole="button">
            <View style={styles.grow}>
              <Text style={styles.bannerTitle}>Finish setting up</Text>
              <Text style={styles.muted}>Turn on the required permissions to lock apps</Text>
            </View>
            <Text style={styles.bannerArrow}>›</Text>
          </Pressable>
        )}

        <View style={styles.stats}>
          <Stat label="Focus today" value={formatDuration((day?.focusMinutes ?? 0) * 60_000)} />
          <Stat label="Blocked today" value={String(attempts)} />
          <Stat label="Screen time" value={usageAccess && day ? formatDuration(screenTime) : '--'} />
        </View>

        <Card style={styles.timerCard}>
          <View style={styles.timerRow}>
            <StepButton label="−" hint="Less time" onPress={() => step(-1)} />
            <Dial size={196} progress={valid ? duration / DIAL_FULL : 0}>
              <TextInput
                style={styles.minutes}
                value={minutes}
                onChangeText={(value) => onMinutes(value.replace(/\D/g, ''))}
                keyboardType="number-pad"
                maxLength={3}
                selectTextOnFocus
                accessibilityLabel="Minutes"
              />
              <Text style={styles.unit}>MINUTES</Text>
            </Dial>
            <StepButton label="+" hint="More time" onPress={() => step(1)} />
          </View>
          <View style={styles.chips}>
            {PRESETS.map((value) => {
              const on = duration === value;
              return (
                <Pressable
                  key={value}
                  style={[styles.chip, on && styles.chipOn]}
                  onPress={() => onMinutes(String(value))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>
                    {formatDuration(value * 60_000)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card>
          <SectionTitle
            title={`Apps to lock (${chosen.length})`}
            action={loadingApps ? undefined : 'Edit'}
            onAction={onEditApps}
          />
          {loadingApps ? (
            <Text style={styles.muted}>Loading apps…</Text>
          ) : (
            <View style={styles.grid}>
              {chosen.map((app) => (
                <View key={app.packageName} style={styles.tile}>
                  <AppIcon app={app} size={48} />
                  <Text style={styles.tileLabel} numberOfLines={1}>
                    {app.label}
                  </Text>
                </View>
              ))}
              <Pressable
                style={styles.tile}
                onPress={onEditApps}
                accessibilityRole="button"
                accessibilityLabel="Add apps"
              >
                <View style={styles.add}>
                  <Text style={styles.addText}>+</Text>
                </View>
                <Text style={styles.tileLabel}>Add</Text>
              </Pressable>
            </View>
          )}
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={startLabel}
          disabled={!ready || !valid || chosen.length === 0}
          onPress={() => setConfirming(true)}
        />
      </View>

      <ConfirmSheet
        visible={confirming}
        title={`Start a ${formatDuration(duration * 60_000)} focus session?`}
        message={`Locked: ${chosen.map((app) => app.label).join(', ')}\n\nOnce started, it cannot be paused or stopped until the time is up.`}
        confirmLabel="Start session"
        bottomInset={bottomInset}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          onStart(duration);
        }}
      />
    </>
  );
}

function StepButton({ label, hint, onPress }: { label: string; hint: string; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.step, pressed && styles.chipOn]}
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={hint}
    >
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  grow: { flex: 1 },
  welcome: { color: colors.muted, fontSize: 13, paddingHorizontal: 4, marginTop: 4 },
  muted: { color: colors.muted, fontSize: 13 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#2A2312',
    borderColor: '#5C4A14',
    borderWidth: 1,
    borderRadius: radius.medium,
    padding: 16,
  },
  bannerTitle: { color: colors.warn, fontSize: 15, fontWeight: '600', marginBottom: 2 },
  bannerArrow: { color: colors.warn, fontSize: 28 },
  stats: { flexDirection: 'row', gap: 10 },
  timerCard: { alignItems: 'center', gap: 20, paddingHorizontal: 12 },
  timerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
  minutes: {
    color: colors.text,
    fontSize: 56,
    fontWeight: '700',
    textAlign: 'center',
    minWidth: 130,
    padding: 0,
  },
  unit: { color: colors.muted, fontSize: 12, letterSpacing: 3 },
  step: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { color: colors.text, fontSize: 24, lineHeight: 28 },
  chips: { flexDirection: 'row', alignSelf: 'stretch', gap: 8 },
  chip: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.surfaceHigh,
    borderRadius: 16,
    paddingVertical: 12,
  },
  chipOn: { backgroundColor: colors.primaryStrong },
  chipText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  chipTextOn: { color: '#FFFFFF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  tile: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  tileLabel: { color: colors.muted, fontSize: 12 },
  add: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { color: colors.primary, fontSize: 24 },
  footer: { paddingHorizontal: 16, paddingVertical: 12 },
});
