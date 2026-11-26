import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { DayReport, InstalledApp, Report } from '../../modules/focus-lock';
import { dayAndMonth, formatDuration, weekday } from '../format';
import { colors, radius } from '../theme';
import { AppIcon, Button, Card, Header, SectionTitle, Stat } from '../ui';

const CHART_HEIGHT = 130;
const SHORT_LIST = 6;

const screenTime = (day: DayReport) => day.apps.reduce((sum, app) => sum + app.ms, 0);

export function DashboardScreen({
  report,
  usageAccess,
  lockable,
  selected,
  onAllowUsage,
}: {
  report: Report | null;
  usageAccess: boolean;
  lockable: InstalledApp[];
  selected: string[];
  onAllowUsage: () => void;
}) {
  // Counted back from today, so the choice stays right when the report reloads.
  const [daysAgo, setDaysAgo] = useState(0);
  const [showAll, setShowAll] = useState(false);

  if (!report) {
    return (
      <View style={styles.content}>
        <Header title="Dashboard" subtitle="Last 7 days" />
        <Text style={styles.muted}>Loading your activity…</Text>
      </View>
    );
  }

  const index = report.days.length - 1 - daysAgo;
  const day = report.days[index];
  const previous = report.days[index - 1];
  const total = screenTime(day);
  const highest = Math.max(...report.days.map(screenTime), 1);
  const weekFocus = report.days.reduce((sum, item) => sum + item.focusMinutes, 0);

  const info = new Map([...lockable, ...report.apps].map((app) => [app.packageName, app]));
  const apps = showAll ? day.apps : day.apps.slice(0, SHORT_LIST);
  const longest = day.apps[0]?.ms ?? 1;
  const attempts = Object.entries(day.attempts).sort((a, b) => b[1] - a[1]);
  const attemptTotal = attempts.reduce((sum, [, count]) => sum + count, 0);
  const dayName = daysAgo === 0 ? 'today' : daysAgo === 1 ? 'yesterday' : `on ${dayAndMonth(day.date)}`;

  // A day with no data would make any comparison misleading.
  const difference = previous && screenTime(previous) > 0 ? total - screenTime(previous) : null;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Header title="Dashboard" subtitle="Last 7 days" />

      {!usageAccess && (
        <Card>
          <SectionTitle title="See your screen time" />
          <Text style={styles.muted}>
            Allow usage access to see how long you spend in each app. This data never leaves your phone.
          </Text>
          <Button label="Allow usage access" onPress={onAllowUsage} />
        </Card>
      )}

      <Card>
        <View>
          <Text style={styles.muted}>Screen time {dayName}</Text>
          <Text style={styles.hero}>{usageAccess ? formatDuration(total) : '--'}</Text>
          {usageAccess && difference !== null && Math.abs(difference) >= 60_000 && (
            <Text style={[styles.change, { color: difference < 0 ? colors.good : colors.warn }]}>
              {difference < 0 ? '▼' : '▲'} {formatDuration(Math.abs(difference))}{' '}
              {difference < 0 ? 'less' : 'more'} than the day before
              {daysAgo === 0 ? ' (so far)' : ''}
            </Text>
          )}
        </View>

        <View style={styles.chart}>
          {report.days.map((item, position) => {
            const ms = screenTime(item);
            const on = position === index;
            return (
              <Pressable
                key={item.date}
                style={styles.column}
                onPress={() => {
                  setDaysAgo(report.days.length - 1 - position);
                  setShowAll(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${dayAndMonth(item.date)}, ${formatDuration(ms)}`}
              >
                <View style={styles.plot}>
                  <View
                    style={[
                      styles.bar,
                      { height: ms > 0 ? Math.max(4, (ms / highest) * CHART_HEIGHT) : 0 },
                      on && styles.barOn,
                    ]}
                  />
                </View>
                <Text style={[styles.axis, on && styles.axisOn]}>
                  {position === report.days.length - 1 ? 'Today' : weekday(item.date)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.footnote}>Tap a bar to see that day</Text>
      </Card>

      <View style={styles.stats}>
        <Stat label="Focus time" value={formatDuration(day.focusMinutes * 60_000)} />
        <Stat label="Sessions" value={String(day.sessions)} />
        <Stat label="Blocked" value={String(attemptTotal)} />
      </View>

      <Card style={styles.weekCard}>
        <Text style={styles.muted}>Total focus, last 7 days</Text>
        <Text style={styles.weekValue}>{formatDuration(weekFocus * 60_000)}</Text>
      </Card>

      {usageAccess && (
        <Card>
          <SectionTitle
            title="Time by app"
            action={day.apps.length > SHORT_LIST ? (showAll ? 'Show less' : 'Show all') : undefined}
            onAction={() => setShowAll(!showAll)}
          />
          {apps.length === 0 && <Text style={styles.muted}>No activity recorded for this day</Text>}
          {apps.map((usage) => {
            const app = info.get(usage.packageName);
            return (
              <View key={usage.packageName} style={styles.row}>
                <AppIcon app={app} />
                <View style={styles.rowBody}>
                  <View style={styles.rowTop}>
                    <Text style={styles.name} numberOfLines={1}>
                      {app?.label ?? usage.packageName}
                    </Text>
                    {selected.includes(usage.packageName) && <Text style={styles.tag}>In lock list</Text>}
                    <Text style={styles.time}>{formatDuration(usage.ms)}</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${Math.max(2, (usage.ms / longest) * 100)}%` }]} />
                  </View>
                </View>
              </View>
            );
          })}
        </Card>
      )}

      {attempts.length > 0 && (
        <Card>
          <SectionTitle title="Blocked during focus" />
          {attempts.map(([target, count]) => (
            <View key={target} style={styles.row}>
              <AppIcon app={info.get(target)} size={32} />
              <Text style={styles.name} numberOfLines={1}>
                {target === 'web' ? 'Website' : (info.get(target)?.label ?? target)}
              </Text>
              <Text style={styles.time}>
                {count} {count === 1 ? 'time' : 'times'}
              </Text>
            </View>
          ))}
        </Card>
      )}

      {usageAccess && (
        <Text style={styles.footnote}>
          Android may delete older activity, so earlier days can appear empty.
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  hero: { color: colors.text, fontSize: 40, fontWeight: '700' },
  change: { fontSize: 13, fontWeight: '600' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  column: { flex: 1, alignItems: 'center', gap: 8 },
  plot: {
    height: CHART_HEIGHT,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bar: {
    width: '70%',
    maxWidth: 28,
    backgroundColor: colors.barIdle,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  barOn: { backgroundColor: colors.primary },
  axis: { color: colors.muted, fontSize: 11 },
  axisOn: { color: colors.text, fontWeight: '700' },
  footnote: { color: colors.muted, fontSize: 11, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 10 },
  weekCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  weekValue: { color: colors.text, fontSize: 20, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBody: { flex: 1, gap: 8 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, color: colors.text, fontSize: 14 },
  time: { color: colors.text, fontSize: 13, fontWeight: '600' },
  tag: {
    color: colors.muted,
    fontSize: 10,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.small,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceHigh },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
});
