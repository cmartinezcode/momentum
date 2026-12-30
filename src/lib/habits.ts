import { addDays, maxIso, startOfWeek, isoWeekday } from './date';
import { matchesRecurrence } from './recurrence';
import type { Habit, MomentumState } from './types';

export function activeHabits(habits: Habit[]): Habit[] {
  return habits
    .filter((h) => !h.archived)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function habitsScheduledOn(habits: Habit[], date: string): Habit[] {
  return activeHabits(habits).filter((h) => matchesRecurrence(h.recurrence, date));
}

export function isHabitDone(habit: Habit, date: string): boolean {
  return Boolean(habit.completions[date]);
}

/** Consecutive scheduled occurrences completed, with grace for today. */
export function habitStreak(habit: Habit, today: string): number {
  let streak = 0;
  let cursor = today;
  for (let i = 0; i < 730; i++) {
    if (cursor < habit.recurrence.startDate) break;
    if (matchesRecurrence(habit.recurrence, cursor)) {
      if (habit.completions[cursor]) {
        streak++;
      } else if (cursor !== today) {
        break;
      }
    }
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Best streak within the last `lookback` days (including the current run). */
export function habitBestStreak(habit: Habit, today: string, lookback = 180): number {
  const start = maxIso(habit.recurrence.startDate, addDays(today, -(lookback - 1)));
  let best = 0;
  let current = 0;
  let cursor = start;
  for (let i = 0; i < lookback + 2 && cursor <= today; i++) {
    if (matchesRecurrence(habit.recurrence, cursor)) {
      if (habit.completions[cursor]) {
        current++;
        if (current > best) best = current;
      } else if (cursor !== today) {
        current = 0;
      }
    }
    cursor = addDays(cursor, 1);
  }
  return Math.max(best, current);
}

export interface HabitStats {
  scheduled: number;
  done: number;
  pct: number;
  streak: number;
  best: number;
  todayScheduled: boolean;
  todayDone: boolean;
}

export function habitStats(habit: Habit, today: string, windowDays = 28): HabitStats {
  const start = maxIso(habit.recurrence.startDate, addDays(today, -(windowDays - 1)));
  let scheduled = 0;
  let done = 0;
  let cursor = start;
  for (let i = 0; i < windowDays + 1 && cursor <= today; i++) {
    if (matchesRecurrence(habit.recurrence, cursor)) {
      scheduled++;
      if (habit.completions[cursor]) done++;
    }
    cursor = addDays(cursor, 1);
  }
  return {
    scheduled,
    done,
    pct: scheduled ? Math.round((done / scheduled) * 100) : 0,
    streak: habitStreak(habit, today),
    best: habitBestStreak(habit, today),
    todayScheduled: matchesRecurrence(habit.recurrence, today),
    todayDone: Boolean(habit.completions[today]),
  };
}

export interface HabitWeekCell {
  date: string;
  scheduled: boolean;
  done: boolean;
  isToday: boolean;
  isFuture: boolean;
}

/** Current week (Mon → Sun) cells for a habit card. */
export function habitWeek(habit: Habit, today: string): HabitWeekCell[] {
  const monday = startOfWeek(today);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return {
      date,
      scheduled: matchesRecurrence(habit.recurrence, date),
      done: Boolean(habit.completions[date]),
      isToday: date === today,
      isFuture: date > today,
    };
  });
}

export type HeatStatus = 'done' | 'missed' | 'pending' | 'future' | 'off';

export interface HeatCell {
  date: string;
  status: HeatStatus;
}

/** Columns of 7 days (Mon → Sun) for the last `weeks` weeks, including the current one. */
export function habitHeatmap(habit: Habit, today: string, weeks = 12): HeatCell[][] {
  const currentMonday = startOfWeek(today);
  const firstMonday = addDays(currentMonday, -(weeks - 1) * 7);
  const columns: HeatCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(firstMonday, w * 7 + d);
      let status: HeatStatus = 'off';
      if (matchesRecurrence(habit.recurrence, date)) {
        if (habit.completions[date]) status = 'done';
        else if (date < today) status = 'missed';
        else if (date === today) status = 'pending';
        else status = 'future';
      }
      col.push({ date, status });
    }
    columns.push(col);
  }
  return columns;
}

/** Weekly completion counts for the last `weeks` weeks (oldest → newest). */
export function habitWeeklySeries(habit: Habit, today: string, weeks = 8): number[] {
  const currentMonday = startOfWeek(today);
  const result: number[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const monday = addDays(currentMonday, -w * 7);
    let count = 0;
    for (let d = 0; d < 7; d++) {
      const date = addDays(monday, d);
      if (date > today) break;
      if (habit.completions[date]) count++;
    }
    result.push(count);
  }
  return result;
}

export function todayHabitProgress(state: MomentumState, today: string): { done: number; total: number } {
  const scheduled = habitsScheduledOn(state.habits, today);
  return {
    total: scheduled.length,
    done: scheduled.filter((h) => h.completions[today]).length,
  };
}

/** Label for the current weekday index in a Mon-first week (for highlights). */
export function todayWeekIndex(today: string): number {
  return isoWeekday(today) - 1;
}
