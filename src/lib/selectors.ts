import { addDays, atTime, dateToIso } from './date';
import { activeHabits } from './habits';
import { matchesRecurrence, nextOccurrence } from './recurrence';
import type { Habit, MomentumState, Priority, Task, TaskSeries } from './types';

export function priorityRank(priority: Priority): number {
  return priority === 'alta' ? 0 : priority === 'media' ? 1 : 2;
}

/** Local calendar day of an ISO datetime string. */
export function localDate(isoDateTime?: string | null): string {
  if (!isoDateTime) return '';
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime.slice(0, 10);
  return dateToIso(date);
}

export function isTaskDone(task: Task): boolean {
  return task.status === 'done';
}

export function timeValue(time?: string | null): number {
  if (!time) return Number.MAX_SAFE_INTEGER;
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Comparator for pending tasks: earlier due date/time first, then priority. */
export function comparePendingTasks(a: Task, b: Task): number {
  const da = a.dueDate ?? '9999-99-99';
  const db = b.dueDate ?? '9999-99-99';
  if (da !== db) return da < db ? -1 : 1;
  const ta = timeValue(a.dueTime);
  const tb = timeValue(b.dueTime);
  if (ta !== tb) return ta - tb;
  const pa = priorityRank(a.priority);
  const pb = priorityRank(b.priority);
  if (pa !== pb) return pa - pb;
  return a.createdAt.localeCompare(b.createdAt);
}

export interface TodayAgenda {
  pending: Task[];
  completed: Task[];
  all: Task[];
  doneCount: number;
  totalCount: number;
  pct: number;
  overdueCount: number;
}

export function todayAgenda(state: MomentumState, today: string): TodayAgenda {
  const pending = state.tasks
    .filter((t) => t.status !== 'done' && t.dueDate && t.dueDate <= today)
    .sort((a, b) => {
      const ao = a.dueDate! < today ? 0 : 1;
      const bo = b.dueDate! < today ? 0 : 1;
      if (ao !== bo) return ao - bo;
      return comparePendingTasks(a, b);
    });
  const completed = state.tasks
    .filter((t) => t.status === 'done' && localDate(t.completedAt) === today)
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  const all = [...pending, ...completed];
  const totalCount = all.length;
  const doneCount = completed.length;
  return {
    pending,
    completed,
    all,
    doneCount,
    totalCount,
    pct: totalCount ? Math.round((doneCount / totalCount) * 100) : 0,
    overdueCount: pending.filter((t) => (t.dueDate ?? '') < today).length,
  };
}

export function upcomingTasks(state: MomentumState, today: string, limit = 4): Task[] {
  return state.tasks
    .filter((t) => t.status !== 'done' && t.dueDate && t.dueDate > today)
    .sort(comparePendingTasks)
    .slice(0, limit);
}

export function futureTasksCount(state: MomentumState, today: string): number {
  return state.tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate > today).length;
}

export function inboxTasks(state: MomentumState): Task[] {
  return state.tasks
    .filter((t) => t.status !== 'done' && !t.dueDate)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface NextOccurrence {
  series: TaskSeries;
  date: string;
}

export function nextSeriesOccurrences(state: MomentumState, today: string, limit = 3): NextOccurrence[] {
  const items: NextOccurrence[] = [];
  for (const series of state.series) {
    if (!series.active) continue;
    const date = nextOccurrence(series.recurrence, today);
    if (date) items.push({ series, date });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, limit);
}

export function taskCountForGoal(state: MomentumState, goalId: string): number {
  return state.tasks.filter((t) => t.goalId === goalId).length;
}

export interface DayAgenda {
  tasks: Task[];
  habits: Habit[];
  goalDeadlines: MomentumState['goals'];
}

export function agendaForDate(state: MomentumState, iso: string): DayAgenda {
  const tasks = state.tasks
    .filter((t) => t.dueDate === iso)
    .sort((a, b) => {
      const ad = a.status === 'done' ? 1 : 0;
      const bd = b.status === 'done' ? 1 : 0;
      if (ad !== bd) return ad - bd;
      return comparePendingTasks(a, b);
    });
  const habits = activeHabits(state.habits).filter((h) => matchesRecurrence(h.recurrence, iso));
  const goalDeadlines = state.goals.filter((g) => g.targetDate === iso);
  return { tasks, habits, goalDeadlines };
}

/** Tasks whose reminder window has been reached and haven't been notified yet. */
export function dueReminders(state: MomentumState, now: Date): Task[] {
  const nowMs = now.getTime();
  return state.tasks.filter((task) => {
    if (task.status === 'done' || task.reminderFiredAt) return false;
    if (!task.dueDate || !task.dueTime || task.reminderMin == null) return false;
    const dueMs = atTime(task.dueDate, task.dueTime).getTime();
    const remindMs = dueMs - task.reminderMin * 60_000;
    return nowMs >= remindMs && nowMs <= dueMs + 30 * 60_000;
  });
}

export function overdueCount(state: MomentumState, today: string): number {
  return state.tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate < today).length;
}

/** Upcoming 7-day workload for compact widgets. */
export function weekLoad(state: MomentumState, today: string, offsetDays = 0): { date: string; pending: number; done: number }[] {
  const result: { date: string; pending: number; done: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(today, offsetDays * 7 + i);
    const tasks = state.tasks.filter((t) => t.dueDate === date);
    result.push({
      date,
      pending: tasks.filter((t) => t.status !== 'done').length,
      done: tasks.filter((t) => t.status === 'done').length,
    });
  }
  return result;
}
