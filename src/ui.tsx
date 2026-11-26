import type { ReactNode } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import type { InstalledApp } from '../modules/focus-lock';
import { colors, radius } from './theme';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.header}>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button">
          <Text style={styles.action}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled,
  quiet,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  quiet?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        quiet && styles.buttonQuiet,
        disabled && styles.buttonDisabled,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <Text style={[styles.buttonText, disabled && styles.buttonTextDisabled]}>{label}</Text>
    </Pressable>
  );
}

export function AppIcon({ app, size = 40 }: { app?: InstalledApp; size?: number }) {
  const box = { width: size, height: size };
  if (app?.icon) return <Image source={{ uri: app.icon }} style={box} />;
  return (
    <View style={[box, styles.iconFallback, { borderRadius: size / 4 }]}>
      <Text style={styles.iconLetter}>{app?.label.charAt(0).toUpperCase() ?? '?'}</Text>
    </View>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Thin bar filled to `progress`, from 0 to 1. */
export function ProgressBar({ progress, color = colors.primary }: { progress: number; color?: string }) {
  const percent = Math.min(1, Math.max(0, progress)) * 100;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${percent}%`, backgroundColor: color }]} />
    </View>
  );
}

const TICKS = 60;

/** Ring of tick marks. `progress` (0 to 1) is the share that is lit, clockwise from the top. */
export function Dial({ progress, size, children }: { progress: number; size: number; children: ReactNode }) {
  const lit = Math.ceil(Math.min(1, Math.max(0, progress)) * TICKS);
  return (
    <View style={{ width: size, height: size }}>
      {Array.from({ length: TICKS }, (_, index) => (
        <View
          key={index}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.tickArm, { transform: [{ rotate: `${(index * 360) / TICKS}deg` }] }]}
        >
          <View style={[styles.tick, index < lit && styles.tickLit]} />
        </View>
      ))}
      <View style={[StyleSheet.absoluteFill, styles.dialCenter]}>{children}</View>
    </View>
  );
}

export function LockGlyph({ color = colors.text, scale = 1 }: { color?: string; scale?: number }) {
  return (
    <View style={{ alignItems: 'center', transform: [{ scale }] }}>
      <View style={[styles.shackle, { borderColor: color }]} />
      <View style={[styles.lockBody, { backgroundColor: color }]}>
        <View style={styles.keyhole} />
      </View>
    </View>
  );
}

/** Bottom sheet that asks before doing something that cannot be undone. */
export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  bottomInset,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  bottomInset: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.grow} onPress={onCancel} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: bottomInset + 16 }]}>
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>{title}</Text>
          <Text style={styles.sheetMessage}>{message}</Text>
          <Button label={confirmLabel} onPress={onConfirm} />
          <Button label="Cancel" onPress={onCancel} quiet />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
  },
  header: { gap: 2, paddingHorizontal: 4 },
  subtitle: { color: colors.muted, fontSize: 13 },
  title: { color: colors.text, fontSize: 28, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  section: { color: colors.text, fontSize: 16, fontWeight: '600' },
  action: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  button: {
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.medium,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  buttonQuiet: { backgroundColor: colors.surfaceHigh },
  buttonDisabled: { backgroundColor: colors.surfaceHigh },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  buttonTextDisabled: { color: colors.muted },
  pressed: { opacity: 0.75 },
  iconFallback: { backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  iconLetter: { color: colors.text, fontWeight: '700' },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 4,
  },
  statValue: { color: colors.text, fontSize: 20, fontWeight: '700' },
  statLabel: { color: colors.muted, fontSize: 12 },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceHigh, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },
  tickArm: { alignItems: 'center' },
  tick: { width: 3, height: 14, borderRadius: 2, backgroundColor: colors.surfaceHigh },
  tickLit: { backgroundColor: colors.primary },
  dialCenter: { alignItems: 'center', justifyContent: 'center' },
  shackle: {
    width: 16,
    height: 11,
    borderWidth: 3,
    borderBottomWidth: 0,
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
  },
  lockBody: { width: 24, height: 18, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  keyhole: { width: 4, height: 7, borderRadius: 2, backgroundColor: colors.bg },
  backdrop: { flex: 1, backgroundColor: 'rgba(3, 6, 14, 0.7)' },
  grow: { flex: 1 },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    gap: 12,
  },
  handle: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.border },
  sheetTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  sheetMessage: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: 4 },
});
