import type { Totals } from '../modules/focus-lock';
import { formatDuration } from './format';

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export type Badge = {
  id: string;
  name: string;
  description: string;
  /** Short text on the medal. */
  mark: string;
  tier: Tier;
  /** The number to reach, in the same unit that `value` returns. */
  target: number;
  value: (totals: Totals) => number;
  /** Writes an amount of this badge's unit, for example "3h 20m" or "2 days". */
  amount: (value: number) => string;
};

const minutes = (value: number) => formatDuration(value * 60_000);
const days = (value: number) => `${value} ${value === 1 ? 'day' : 'days'}`;
const sessions = (value: number) => `${value} ${value === 1 ? 'session' : 'sessions'}`;

function hours(id: string, name: string, count: number, tier: Tier): Badge {
  return {
    id,
    name,
    description: `Focus for ${count} ${count === 1 ? 'hour' : 'hours'} in total`,
    mark: `${count}h`,
    tier,
    target: count * 60,
    value: (totals) => totals.focusMinutes,
    amount: minutes,
  };
}

function streak(id: string, name: string, count: number, tier: Tier): Badge {
  return {
    id,
    name,
    description: `Focus 25 minutes or more, ${count} days in a row`,
    mark: `${count}d`,
    tier,
    target: count,
    // The best streak counts, so an earned badge is never taken away.
    value: (totals) => totals.bestStreak,
    amount: days,
  };
}

/** Badges earned with total focus time, easiest first. They also set the user's level. */
export const HOUR_BADGES: Badge[] = [
  hours('starter', 'Starter', 1, 'bronze'),
  hours('focused', 'Focused', 5, 'bronze'),
  hours('committed', 'Committed', 10, 'silver'),
  hours('deep-worker', 'Deep Worker', 25, 'silver'),
  hours('disciplined', 'Disciplined', 50, 'gold'),
  hours('master', 'Master', 100, 'gold'),
  hours('elite', 'Elite', 250, 'platinum'),
  hours('legend', 'Legend', 500, 'diamond'),
];

export const SPECIAL_BADGES: Badge[] = [
  {
    id: 'first-step',
    name: 'First Step',
    description: 'Complete your first focus session',
    mark: '1st',
    tier: 'bronze',
    target: 1,
    value: (totals) => totals.sessions,
    amount: sessions,
  },
  {
    id: 'deep-dive',
    name: 'Deep Dive',
    description: 'Finish a single 2 hour session',
    mark: '2h',
    tier: 'gold',
    target: 120,
    value: (totals) => totals.longestMinutes,
    amount: minutes,
  },
  streak('on-a-roll', 'On a Roll', 3, 'silver'),
  streak('unstoppable', 'Unstoppable', 7, 'gold'),
  streak('iron-habit', 'Iron Habit', 30, 'diamond'),
];

export const isEarned = (badge: Badge, totals: Totals) => badge.value(totals) >= badge.target;

export const progressOf = (badge: Badge, totals: Totals) =>
  Math.min(1, badge.value(totals) / badge.target);
