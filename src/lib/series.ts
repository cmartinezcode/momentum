import { addDays, maxIso, nowIso, uid } from './date';
import { matchesRecurrence, normalizeRecurrence } from './recurrence';
import type { MomentumState, SeriesDraft, Task, TaskSeries } from './types';

export const SERIES_LOOKBACK_DAYS = 7;
export const SERIES_HORIZON_DAYS = 28;

export function seriesToTask(
  series: TaskSeries,
  date: string,
  options: { done?: boolean; completedAt?: string | null; createdAt?: string; now?: string } = {},
): Task {
  const done = Boolean(options.done);
  const now = options.now ?? nowIso();
  return {
    id: `occ_${series.id}_${date}`,
    title: series.title,
    notes: series.notes,
    priority: series.priority,
    category: series.category,
    tags: [...series.tags],
    subtasks: series.subtasks.map((s) => ({ id: uid('st'), title: s.title, done })),
    goalId: series.goalId ?? null,
    milestoneId: series.milestoneId ?? null,
    dueDate: date,
    dueTime: series.dueTime ?? null,
    reminderMin: series.reminderMin ?? null,
    reminderFiredAt: null,
    status: done ? 'done' : 'todo',
    completedAt: done ? (options.completedAt ?? now) : null,
    createdAt: options.createdAt ?? now,
    updatedAt: options.completedAt ?? now,
    seriesId: series.id,
    occurrenceDate: date,
  };
}

/**
 * Adds any missing occurrence between lookback and horizon.
 * Deterministic IDs + (seriesId, occurrenceDate) pairs prevent duplicates.
 * Existing occurrences (edited, completed or postponed) are never overwritten.
 */
export function ensureSeriesInstances(state: MomentumState, today: string, now = nowIso()): MomentumState {
  if (state.series.length === 0) return state;
  const seen = new Set<string>();
  for (const t of state.tasks) {
    if (t.seriesId && t.occurrenceDate) seen.add(`${t.seriesId}|${t.occurrenceDate}`);
  }
  const added: Task[] = [];
  for (const series of state.series) {
    if (!series.active) continue;
    const from = maxIso(series.recurrence.startDate, addDays(today, -SERIES_LOOKBACK_DAYS));
    const to = addDays(today, SERIES_HORIZON_DAYS);
    if (from > to) continue;
    const skipped = new Set(series.skippedDates ?? []);
    let cursor = from;
    for (let i = 0; i < SERIES_LOOKBACK_DAYS + SERIES_HORIZON_DAYS + 2 && cursor <= to; i++) {
      if (matchesRecurrence(series.recurrence, cursor)) {
        const key = `${series.id}|${cursor}`;
        const id = `occ_${series.id}_${cursor}`;
        if (!seen.has(key) && !skipped.has(cursor) && !state.tasks.some((t) => t.id === id)) {
          seen.add(key);
          added.push(seriesToTask(series, cursor, { now }));
        }
      }
      cursor = addDays(cursor, 1);
    }
  }
  return added.length ? { ...state, tasks: [...state.tasks, ...added] } : state;
}

export function buildSeries(draft: SeriesDraft, today: string, now = nowIso()): TaskSeries {
  const recurrence = normalizeRecurrence({ ...draft.recurrence, startDate: draft.recurrence.startDate || today });
  return {
    id: uid('ser'),
    title: draft.title.trim(),
    notes: draft.notes.trim() || undefined,
    priority: draft.priority,
    category: draft.category || undefined,
    tags: draft.tags,
    subtasks: draft.subtasks
      .filter((s) => s.title.trim())
      .map((s) => ({ id: s.id ?? uid('st'), title: s.title.trim() })),
    goalId: draft.goalId ?? null,
    milestoneId: draft.milestoneId ?? null,
    dueTime: draft.dueTime || null,
    reminderMin: draft.reminderMin ?? null,
    recurrence,
    active: draft.active,
    skippedDates: [],
    createdAt: now,
  };
}

/**
 * Applies edits to a series: completed history is kept, future pending
 * occurrences are regenerated from the new template.
 */
export function applySeriesUpdate(
  state: MomentumState,
  seriesId: string,
  draft: SeriesDraft,
  today: string,
  now = nowIso(),
): MomentumState {
  const existing = state.series.find((s) => s.id === seriesId);
  if (!existing) return state;
  const recurrence = normalizeRecurrence({ ...draft.recurrence, startDate: draft.recurrence.startDate || today });
  const updated: TaskSeries = {
    ...existing,
    title: draft.title.trim(),
    notes: draft.notes.trim() || undefined,
    priority: draft.priority,
    category: draft.category || undefined,
    tags: draft.tags,
    subtasks: draft.subtasks
      .filter((s) => s.title.trim())
      .map((s) => ({ id: s.id ?? uid('st'), title: s.title.trim() })),
    goalId: draft.goalId ?? null,
    milestoneId: draft.milestoneId ?? null,
    dueTime: draft.dueTime || null,
    reminderMin: draft.reminderMin ?? null,
    recurrence,
    active: draft.active,
  };
  const keepTasks = state.tasks.filter((t) => {
    if (t.seriesId !== seriesId) return true;
    if (t.status === 'done') return true; // keep history
    const occ = t.occurrenceDate ?? '';
    return occ < today; // keep past occurrences; regenerate today onwards
  });
  const next: MomentumState = {
    ...state,
    series: state.series.map((s) => (s.id === seriesId ? updated : s)),
    tasks: keepTasks,
  };
  return ensureSeriesInstances(next, today, now);
}

/** Pausing or deleting a series removes future pending occurrences, keeping history. */
export function removeSeriesPending(state: MomentumState, seriesId: string, today: string, futureOnly: boolean): MomentumState {
  return {
    ...state,
    tasks: state.tasks.filter((t) => {
      if (t.seriesId !== seriesId) return true;
      if (t.status === 'done') return true;
      if (!futureOnly) return false;
      return (t.occurrenceDate ?? '') < today;
    }),
  };
}
