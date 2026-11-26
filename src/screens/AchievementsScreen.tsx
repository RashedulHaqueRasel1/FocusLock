import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Totals } from '../../modules/focus-lock';
import { HOUR_BADGES, SPECIAL_BADGES, isEarned, progressOf, type Badge } from '../badges';
import { formatDuration } from '../format';
import { colors, radius, tierColors } from '../theme';
import { Card, Header, LockGlyph, ProgressBar, SectionTitle, Stat } from '../ui';

export function AchievementsScreen({ totals }: { totals?: Totals }) {
  if (!totals) {
    return (
      <View style={styles.content}>
        <Header title="Achievements" subtitle="Your focus journey" />
        <Text style={styles.muted}>Loading your achievements…</Text>
      </View>
    );
  }

  const level = HOUR_BADGES.filter((badge) => isEarned(badge, totals)).at(-1);
  const next = HOUR_BADGES.find((badge) => !isEarned(badge, totals));
  const all = [...HOUR_BADGES, ...SPECIAL_BADGES];
  const earned = all.filter((badge) => isEarned(badge, totals)).length;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Header title="Achievements" subtitle={`${earned} of ${all.length} badges earned`} />

      <Card style={styles.hero}>
        <Medal badge={level ?? HOUR_BADGES[0]} earned={level !== undefined} size={104} />
        <Text style={styles.muted}>YOUR LEVEL</Text>
        <Text style={styles.level}>{level?.name ?? 'Beginner'}</Text>
        <Text style={styles.total}>{formatDuration(totals.focusMinutes * 60_000)} focused in total</Text>
        <View style={styles.next}>
          <ProgressBar progress={next ? progressOf(next, totals) : 1} />
          <Text style={styles.muted}>
            {next
              ? `${next.amount(next.target - next.value(totals))} more to reach ${next.name}`
              : 'You have reached the highest level'}
          </Text>
        </View>
      </Card>

      <View style={styles.stats}>
        <Stat label="Current streak" value={`${totals.currentStreak}d`} />
        <Stat label="Best streak" value={`${totals.bestStreak}d`} />
        <Stat label="Longest session" value={formatDuration(totals.longestMinutes * 60_000)} />
      </View>

      <SectionTitle title="Focus time" />
      <BadgeGrid badges={HOUR_BADGES} totals={totals} />

      <SectionTitle title="Habits and milestones" />
      <BadgeGrid badges={SPECIAL_BADGES} totals={totals} />

      <Text style={styles.footnote}>Only completed focus sessions count towards badges.</Text>
    </ScrollView>
  );
}

function BadgeGrid({ badges, totals }: { badges: Badge[]; totals: Totals }) {
  return (
    <View style={styles.grid}>
      {badges.map((badge) => {
        const earned = isEarned(badge, totals);
        return (
          <View
            key={badge.id}
            style={[styles.badge, earned && { borderColor: tierColors[badge.tier] }]}
            accessible
            accessibilityLabel={`${badge.name}, ${earned ? 'earned' : 'locked'}. ${badge.description}`}
          >
            <Medal badge={badge} earned={earned} size={68} />
            <Text style={styles.name}>{badge.name}</Text>
            <Text style={styles.description}>{badge.description}</Text>
            <View style={styles.status}>
              {earned ? (
                <Text style={[styles.earned, { color: tierColors[badge.tier] }]}>✓ Earned</Text>
              ) : (
                <>
                  <ProgressBar progress={progressOf(badge, totals)} />
                  <Text style={styles.muted}>
                    {badge.amount(badge.value(totals))} / {badge.amount(badge.target)}
                  </Text>
                </>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** A medal on a ribbon, in the tier's colour once earned. */
function Medal({ badge, earned, size }: { badge: Badge; earned: boolean; size: number }) {
  const color = earned ? tierColors[badge.tier] : colors.border;
  const ribbon = { width: size * 0.22, height: size * 0.42, backgroundColor: color, opacity: 0.55 };

  return (
    <View style={{ width: size, height: size * 1.16, alignItems: 'center' }}>
      <View style={[styles.ribbons, { top: size * 0.68 }]}>
        <View style={[ribbon, { transform: [{ rotate: '24deg' }] }]} />
        <View style={[ribbon, { transform: [{ rotate: '-24deg' }] }]} />
      </View>
      <View
        style={[
          styles.disc,
          { width: size, height: size, borderRadius: size / 2, borderColor: color, borderWidth: size * 0.07 },
        ]}
      >
        {earned ? (
          <Text style={[styles.mark, { color, fontSize: size * 0.27 }]}>{badge.mark}</Text>
        ) : (
          <LockGlyph color={colors.muted} scale={size / 70} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  muted: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  hero: { alignItems: 'center', gap: 6, paddingVertical: 24 },
  level: { color: colors.text, fontSize: 28, fontWeight: '700' },
  total: { color: colors.text, fontSize: 14 },
  next: { alignSelf: 'stretch', gap: 8, marginTop: 12 },
  stats: { flexDirection: 'row', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  badge: {
    width: '48.5%',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.large,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  name: { color: colors.text, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  description: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  // Pushed to the bottom, so cards in a row line up.
  status: { alignSelf: 'stretch', gap: 6, marginTop: 'auto', paddingTop: 4 },
  earned: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  ribbons: { position: 'absolute', flexDirection: 'row', gap: 6 },
  disc: { backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' },
  mark: { fontWeight: '800' },
  footnote: { color: colors.muted, fontSize: 11, textAlign: 'center' },
});
