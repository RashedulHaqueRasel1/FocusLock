import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StatusBar as NativeStatusBar, StyleSheet, View } from 'react-native';

import FocusLock, { type FocusStatus, type InstalledApp, type Report } from './modules/focus-lock';
import { AppPicker } from './src/AppPicker';
import { DEFAULT_PACKAGES, lockTargets } from './src/appFamilies';
import { run, showError } from './src/errors';
import { AchievementsScreen } from './src/screens/AchievementsScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { FocusScreen } from './src/screens/FocusScreen';
import { SessionScreen } from './src/screens/SessionScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TabBar, type Tab } from './src/TabBar';
import { colors } from './src/theme';

const REPORT_REFRESH_MS = 60_000;

export default function App() {
  const [status, setStatus] = useState<FocusStatus>(() => FocusLock.getStatus());
  const [insets, setInsets] = useState(readInsets);
  const [apps, setApps] = useState<InstalledApp[] | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [selected, setSelected] = useState<string[]>(
    () => FocusLock.getSelectedApps() ?? DEFAULT_PACKAGES,
  );
  const [tab, setTab] = useState<Tab>('focus');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [minutes, setMinutes] = useState('25');

  const refresh = useCallback(() => {
    setStatus(FocusLock.getStatus());
    const next = readInsets();
    setInsets((current) => (current.top === next.top && current.bottom === next.bottom ? current : next));
  }, []);

  const loadApps = useCallback(async () => {
    try {
      setApps(await FocusLock.getLockableApps());
    } catch (error) {
      setApps([]);
      showError('Could not load your apps', error);
    }
  }, []);

  const loadReport = useCallback(async () => {
    try {
      setReport(await FocusLock.getReport());
    } catch (error) {
      showError('Could not load your activity', error);
    }
  }, []);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  useEffect(() => {
    const timer = setInterval(refresh, 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      refresh();
      if (state === 'active') loadReport();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refresh, loadReport]);

  // Reloads when the user changes tab, grants access or a session ends, then once a minute.
  const running = status.remainingMs > 0;
  useEffect(() => {
    loadReport();
    const timer = setInterval(loadReport, REPORT_REFRESH_MS);
    return () => clearInterval(timer);
  }, [loadReport, tab, running, status.usageAccess]);

  // Only apps that are installed right now are shown and counted.
  const chosen = (apps ?? []).filter((app) => selected.includes(app.packageName));

  const toggle = (packageName: string) => {
    const next = selected.includes(packageName)
      ? selected.filter((item) => item !== packageName)
      : [...selected, packageName];
    setSelected(next);
    FocusLock.setSelectedApps(next);
  };

  const start = async (duration: number) => {
    const targets = lockTargets(chosen.map((app) => app.packageName));
    try {
      await FocusLock.startSession(duration, targets.packages, targets.domains);
      setTab('focus');
    } catch (error) {
      showError('Could not start the session', error);
    }
    refresh();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar style="light" />

      {running ? (
        <View style={[styles.body, { paddingBottom: insets.bottom }]}>
          <SessionScreen
            status={status}
            chosen={chosen}
            onFixAccessibility={run(() => FocusLock.openAccessibilitySettings())}
          />
        </View>
      ) : (
        <>
          <View style={styles.body}>
            {tab === 'focus' && (
              <FocusScreen
                minutes={minutes}
                onMinutes={setMinutes}
                chosen={chosen}
                loadingApps={apps === null}
                ready={status.serviceRunning && status.adminEnabled}
                day={report?.days.at(-1)}
                usageAccess={status.usageAccess}
                bottomInset={insets.bottom}
                onEditApps={() => {
                  setPickerOpen(true);
                  loadApps();
                }}
                onOpenSetup={() => setTab('setup')}
                onStart={start}
              />
            )}
            {tab === 'dashboard' && (
              <DashboardScreen
                report={report}
                usageAccess={status.usageAccess}
                lockable={apps ?? []}
                selected={selected}
                onAllowUsage={run(() => FocusLock.openUsageAccessSettings())}
              />
            )}
            {tab === 'awards' && <AchievementsScreen totals={report?.totals} />}
            {tab === 'setup' && <SettingsScreen status={status} insets={insets} onChanged={refresh} />}
          </View>
          <TabBar tab={tab} bottomInset={insets.bottom} onChange={setTab} />
        </>
      )}

      <AppPicker
        visible={pickerOpen && !running}
        apps={apps ?? []}
        selected={selected}
        insets={insets}
        onToggle={toggle}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}

function readInsets() {
  const { top, bottom } = FocusLock.getInsets();
  // The window may not be measured yet on the very first frame.
  return { top: top || (NativeStatusBar.currentHeight ?? 0), bottom };
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1 },
});
