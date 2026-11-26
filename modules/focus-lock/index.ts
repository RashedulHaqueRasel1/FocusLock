import { requireNativeModule } from 'expo';

export type FocusStatus = {
  accessibilityEnabled: boolean;
  serviceRunning: boolean;
  adminEnabled: boolean;
  remainingMs: number;
  totalMs: number;
  usageAccess: boolean;
  batteryUnrestricted: boolean;
  /** Xiaomi's Autostart switch. Null when the phone does not let apps read it. */
  autostartAllowed: boolean | null;
  /** False on brands such as Samsung and Google that have no Autostart switch. */
  hasAutostartSetting: boolean;
  /** Manufacturer name, for example "Samsung". */
  brand: string;
  confirmedSteps: SetupStep[];
};

/** All-time focus numbers. */
export type Totals = {
  focusMinutes: number;
  sessions: number;
  longestMinutes: number;
  /** Days in a row with at least 25 minutes of focus. */
  currentStreak: number;
  bestStreak: number;
};

/** Setup steps the user can mark as done by hand. */
export type SetupStep = 'autostart' | 'battery';

export type InstalledApp = {
  packageName: string;
  label: string;
  /** PNG data URI, or an empty string when the icon could not be drawn. */
  icon: string;
};

export type DayReport = {
  /** yyyy-MM-dd in the phone's time zone. */
  date: string;
  /** Screen time per app, longest first. Empty without usage access. */
  apps: { packageName: string; ms: number }[];
  focusMinutes: number;
  sessions: number;
  /** Tries at opening something locked, per package name. Websites are counted as "web". */
  attempts: Record<string, number>;
};

export type Report = {
  /** Seven days, oldest first. The last one is today. */
  days: DayReport[];
  /** Name and icon of every app that appears in `days[].apps`. */
  apps: InstalledApp[];
  totals: Totals;
};

// Native functions reject extra arguments, so never pass one of these straight to `onPress`:
// the press event would be sent as an argument and the call would throw.
type FocusLockNativeModule = {
  getStatus(): FocusStatus;
  getReport(): Promise<Report>;
  getInsets(): { top: number; bottom: number };
  getLockableApps(): Promise<InstalledApp[]>;
  getSelectedApps(): string[] | null;
  setSelectedApps(packages: string[]): void;
  startSession(minutes: number, packages: string[], domains: string[]): Promise<void>;
  openAccessibilitySettings(): void;
  openUsageAccessSettings(): void;
  requestDeviceAdmin(): void;
  removeDeviceAdmin(): void;
  openAutostartSettings(): void;
  openAppSettings(): void;
  requestUnrestrictedBattery(): void;
  confirmSetupStep(step: SetupStep): void;
};

export default requireNativeModule<FocusLockNativeModule>('FocusLock');
