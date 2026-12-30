import { addDays, formatBadgeDate, isoWeekday, weekdayName, weekdayMini } from './date';
import { goalBreakdown, type GoalBreakdown } from './goals';
import { activeHabits } from './habits';
import { matchesRecurrence } from './recurrence';
import { localDate, priorityRank } from './selectors';
import type { Goal, Habit, MomentumState, Priority, Task } from './types';

export type StatsPeriod = 'week' | 'month';

export interface DayBucket {
  date: string;
  count: number;
  label: string;
  shortLabel: string;
  isToday: boolean;
}

export interface CategorySlice {
  name: string;
  count: number;
  pct: number;
}

export interface HabitConsistencyRow {
  habit: Habit;
  scheduled: number;
  done: number;
  pct: number;
  streak: number;
}

export interface GoalStatItem {
  goal: Goal;
  breakdown: GoalBreakdown;
}

export interface PeriodStats {
  period: StatsPeriod;
  days: number;
  start: string;
  end: string;
  completed: number;
  prevCompleted: number;
  deltaPct: number | null;
  buckets: DayBucket[];
  bestDay: DayBucket | null;
  categories: CategorySlice[];
  priorities: { priority: Priority; count: number }[];
  habits: {
    scheduled: number;
    done: number;
    pct: number;
    rows: HabitConsistencyRow[];
  };
  goals: {
    active: number;
    completed: number;
    avgProgress: number;
    completedInPeriod: number;
    items: GoalStatItem[];
  };
  activeDays: number;
}

function inRange(day: string, start: string, end: string): boolean {
  return day >= start && day <= end;
}

export function statsForPeriod(state: MomentumState, today: string, period: StatsPeriod): PeriodStats {
  const days = period === 'week' ? 7 : 30;
  const start = addDays(today, -(days - 1));
  const end = today;
  const prevEnd = addDays(start, -1);
  const prevStart = addDays(prevEnd, -(days - 1));

  const completedTasks = state.tasks.filter((t) => t.status === 'done' && t.completedAt);
  const countsByDay = new Map<string, number>();
  let completed = 0;
  let prevCompleted = 0;
  const periodTasks: Task[] = [];

  for (const task of completedTasks) {
    const day = localDate(task.completedAt);
    if (inRange(day, start, end)) {
      completed++;
      periodTasks.push(task);
      countsByDay.set(day, (countsByDay.get(day) ?? 0) + 1);
    } else if (inRange(day, prevStart, prevEnd)) {
      prevCompleted++;
    }
  }

  const buckets: DayBucket[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    buckets.push({
      date,
      count: countsByDay.get(date) ?? 0,
      label: period === 'week' ? weekdayName(date, 'short') : formatBadgeDate(date, today),
      shortLabel: period === 'week' ? weekdayMini(date) : String(Number(date.slice(8, 10))),
      isToday: date === today,
    });
  }

  const bestDay = buckets.reduce<DayBucket | null>((best, b) => {
    if (b.count === 0) return best;
    if (!best || b.count > best.count) return b;
    return best;
  }, null);

  const catMap = new Map<string, number>();
  for (const t of periodTasks) {
    const name = t.category?.trim() || 'Sin categoría';
    catMap.set(name, (catMap.get(name) ?? 0) + 1);
  }
  const categories: CategorySlice[] = [...catMap.entries()]
    .map(([name, count]) => ({ name, count, pct: completed ? Math.round((count / completed) * 100) : 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const priorities: { priority: Priority; count: number }[] = (['alta', 'media', 'baja'] as Priority[]).map(
    (priority) => ({
      priority,
      count: periodTasks.filter((t) => t.priority === priority).length,
    }),
  );

  const rows: HabitConsistencyRow[] = activeHabits(state.habits).map((habit) => {
    let scheduled = 0;
    let done = 0;
    let streak = 0;
    let windowTotal = 0;
    for (let i = 0; i < days; i++) {
      const date = addDays(start, i);
      if (!matchesRecurrence(habit.recurrence, date)) continue;
      windowTotal++;
      scheduled++;
      if (habit.completions[date]) {
        done++;
        streak++;
      } else if (date !== today) {
        streak = 0;
      }
    }
    // Current streak can extend before the window.
    if (streak === windowTotal && windowTotal > 0) {
      let cursor = addDays(start, -1);
      for (let i = 0; i < 365; i++) {
        if (matchesRecurrence(habit.recurrence, cursor)) {
          if (habit.completions[cursor]) streak++;
          else break;
        }
        cursor = addDays(cursor, -1);
      }
    }
    return { habit, scheduled, done, pct: scheduled ? Math.round((done / scheduled) * 100) : 0, streak };
  });
  const habitScheduled = rows.reduce((acc, r) => acc + r.scheduled, 0);
  const habitDone = rows.reduce((acc, r) => acc + r.done, 0);

  const goalItems: GoalStatItem[] = state.goals.map((goal) => ({
    goal,
    breakdown: goalBreakdown(goal, state.tasks),
  }));
  const active = goalItems.filter((g) => g.goal.status === 'active');
  const doneGoals = goalItems.filter((g) => g.goal.status === 'done');
  const avgProgress = active.length
    ? Math.round(active.reduce((acc, g) => acc + g.breakdown.pct, 0) / active.length)
    : 0;
  const completedInPeriod = state.goals.filter(
    (g) => g.completedAt && inRange(localDate(g.completedAt), start, end),
  ).length;

  const deltaPct =
    prevCompleted === 0 ? (completed > 0 ? null : 0) : Math.round(((completed - prevCompleted) / prevCompleted) * 100);

  return {
    period,
    days,
    start,
    end,
    completed,
    prevCompleted,
    deltaPct,
    buckets,
    bestDay,
    categories,
    priorities,
    habits: { scheduled: habitScheduled, done: habitDone, pct: habitScheduled ? Math.round((habitDone / habitScheduled) * 100) : 0, rows },
    goals: {
      active: active.length,
      completed: doneGoals.length,
      avgProgress,
      completedInPeriod,
      items: [...active, ...doneGoals],
    },
    activeDays: buckets.filter((b) => b.count > 0).length,
  };
}

/** Completed tasks per weekday across the last 8 weeks (used in insights). */
export function weekdayHighlight(state: MomentumState, today: string): { day: string; count: number } | null {
  const totals = new Map<number, number>();
  for (const t of state.tasks) {
    if (t.status !== 'done' || !t.completedAt) continue;
    const day = localDate(t.completedAt);
    if (day < addDays(today, -55)) continue;
    const idx = isoWeekday(day);
    totals.set(idx, (totals.get(idx) ?? 0) + 1);
  }
  if (totals.size === 0) return null;
  const [idx, count] = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
  return { day: weekdayName(addDays(today, idx - isoWeekday(today)), 'long'), count };
}

/** Average number of tasks completed on active days. */
export function focusScore(stats: PeriodStats): number {
  if (stats.activeDays === 0) return 0;
  return Math.round((stats.completed / stats.activeDays) * 10) / 10;
}

export { priorityRank };
