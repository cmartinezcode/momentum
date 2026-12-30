import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { nowIso, startOfWeek, todayIso, uid } from './date';
import { createDemoState } from './demo';
import { reconcileState } from './goals';
import { normalizeRecurrence } from './recurrence';
import {
  applySeriesUpdate,
  buildSeries,
  ensureSeriesInstances,
  removeSeriesPending,
} from './series';
import { emptyState, loadState, saveState } from './storage';
import type {
  Goal,
  GoalDraft,
  Habit,
  HabitDraft,
  MomentumState,
  Priority,
  SeriesDraft,
  Settings,
  Task,
  TaskDraft,
  TaskSeries,
  TaskStatus,
} from './types';

export interface Actions {
  addTask(draft: TaskDraft): void;
  updateTask(id: string, draft: TaskDraft): void;
  deleteTask(id: string): void;
  toggleTask(id: string): void;
  setTaskStatus(id: string, status: TaskStatus): void;
  postponeTask(id: string, date: string): void;
  toggleSubtask(taskId: string, subtaskId: string): void;
  quickAddTask(title: string, date: string | null): void;
  addGoal(draft: GoalDraft): string | null;
  updateGoal(id: string, draft: GoalDraft): void;
  deleteGoal(id: string): void;
  toggleMilestone(goalId: string, milestoneId: string): void;
  addMilestone(goalId: string, title: string): void;
  removeMilestone(goalId: string, milestoneId: string): void;
  addGoalNote(goalId: string, text: string): void;
  addHabit(draft: HabitDraft): void;
  updateHabit(id: string, draft: HabitDraft): void;
  deleteHabit(id: string): void;
  toggleHabitDate(habitId: string, date: string): void;
  addSeries(draft: SeriesDraft): void;
  updateSeries(id: string, draft: SeriesDraft): void;
  deleteSeries(id: string): void;
  toggleSeriesActive(id: string): void;
  captureInbox(title: string): void;
  assignInbox(taskId: string, date: string): void;
  markReminderFired(ids: string[]): void;
  updateSettings(patch: Partial<Settings>): void;
  resetAll(): void;
  loadDemo(): void;
  replaceState(state: MomentumState): void;
}

export interface TaskFormOptions {
  task?: Task;
  defaults?: Partial<TaskDraft>;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
}

export interface ToastOptions {
  action?: { label: string; onClick: () => void };
  tone?: 'default' | 'success';
}

export interface AppUi {
  openTaskForm(options?: TaskFormOptions): void;
  openGoalForm(goal?: Goal): void;
  openHabitForm(habit?: Habit): void;
  openSeriesForm(series?: TaskSeries): void;
  openCommand(): void;
  confirm(options: ConfirmOptions): void;
  toast(message: string, options?: ToastOptions): void;
  navigate(path: string): void;
  requestNotifications(): Promise<void>;
}

export interface AppContextValue {
  state: MomentumState;
  today: string;
  actions: Actions;
  ui: AppUi;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppContext.Provider');
  return ctx;
}

function cleanDraft(draft: TaskDraft) {
  return {
    title: draft.title.trim(),
    notes: draft.notes.trim() || undefined,
    priority: draft.priority,
    category: draft.category.trim() || undefined,
    tags: draft.tags.map((t) => t.trim()).filter(Boolean),
    subtasks: draft.subtasks
      .filter((s) => s.title.trim())
      .map((s) => ({ id: s.id ?? uid('st'), title: s.title.trim(), done: Boolean(s.done) })),
    goalId: draft.goalId || null,
    milestoneId: draft.goalId ? draft.milestoneId || null : null,
    dueDate: draft.dueDate || null,
    dueTime: draft.dueDate ? draft.dueTime || null : null,
    reminderMin: draft.dueDate && draft.dueTime ? (draft.reminderMin ?? null) : null,
  };
}

export function useMomentumEngine(): { state: MomentumState; today: string; actions: Actions } {
  const [today, setToday] = useState<string>(() => todayIso());
  const todayRef = useRef(today);
  todayRef.current = today;

  const [state, setState] = useState<MomentumState>(() => {
    const currentDay = todayIso();
    const base = loadState() ?? createDemoState(currentDay, nowIso());
    return reconcileState(ensureSeriesInstances(base, currentDay, nowIso()), nowIso());
  });
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    saveState(state);
  }, [state]);

  // Keep the day fresh while the app stays open (and when returning to the tab).
  useEffect(() => {
    const check = () => {
      const nextDay = todayIso();
      if (nextDay !== todayRef.current) {
        todayRef.current = nextDay;
        setToday(nextDay);
        setState((prev) => reconcileState(ensureSeriesInstances(prev, nextDay, nowIso()), nowIso()));
      }
    };
    const interval = window.setInterval(check, 30_000);
    window.addEventListener('focus', check);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const commit = useCallback((updater: (prev: MomentumState) => MomentumState) => {
    setState((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      const day = todayRef.current;
      const now = nowIso();
      return reconcileState(ensureSeriesInstances(next, day, now), now);
    });
  }, []);

  const actions = useMemo<Actions>(() => {
    const patchTask = (id: string, patch: Partial<Task> | ((task: Task) => Partial<Task>)) =>
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== id) return task;
          const changes = typeof patch === 'function' ? patch(task) : patch;
          return { ...task, ...changes, updatedAt: nowIso() };
        }),
      }));

    return {
      addTask(draft) {
        const fields = cleanDraft(draft);
        if (!fields.title) return;
        const now = nowIso();
        if (draft.recurrence) {
          const startDate = draft.recurrence.startDate || fields.dueDate || todayRef.current;
          const recurrence = normalizeRecurrence({ ...draft.recurrence, startDate });
          const series = buildSeries(
            {
              title: fields.title,
              notes: fields.notes ?? '',
              priority: fields.priority,
              category: fields.category ?? '',
              tags: fields.tags,
              subtasks: fields.subtasks.map((s) => ({ id: s.id, title: s.title })),
              goalId: fields.goalId,
              milestoneId: fields.milestoneId,
              dueTime: fields.dueTime,
              reminderMin: fields.reminderMin,
              recurrence,
              active: true,
            },
            todayRef.current,
            now,
          );
          commit((prev) => ({ ...prev, series: [...prev.series, series] }));
          return;
        }
        const task: Task = {
          id: uid('task'),
          ...fields,
          status: 'todo',
          completedAt: null,
          createdAt: now,
          updatedAt: now,
          reminderFiredAt: null,
          postponedCount: 0,
          seriesId: null,
          occurrenceDate: null,
        };
        commit((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
      },

      updateTask(id, draft) {
        const fields = cleanDraft(draft);
        if (!fields.title) return;
        patchTask(id, (task) => {
          const timingChanged =
            task.dueDate !== fields.dueDate || task.dueTime !== fields.dueTime || task.reminderMin !== fields.reminderMin;
          return { ...fields, reminderFiredAt: timingChanged ? null : task.reminderFiredAt };
        });
      },

      deleteTask(id) {
        commit((prev) => {
          const target = prev.tasks.find((t) => t.id === id);
          if (!target) return prev;
          const series = target.seriesId
            ? prev.series.map((s) =>
                s.id === target.seriesId && target.occurrenceDate && !(s.skippedDates ?? []).includes(target.occurrenceDate)
                  ? { ...s, skippedDates: [...(s.skippedDates ?? []), target.occurrenceDate] }
                  : s,
              )
            : prev.series;
          return { ...prev, series, tasks: prev.tasks.filter((t) => t.id !== id) };
        });
      },

      toggleTask(id) {
        commit((prev) => ({
          ...prev,
          tasks: prev.tasks.map((task) => {
            if (task.id !== id) return task;
            const nowDone = task.status !== 'done';
            return {
              ...task,
              status: nowDone ? 'done' : 'todo',
              completedAt: nowDone ? nowIso() : null,
              updatedAt: nowIso(),
            };
          }),
        }));
      },

      setTaskStatus(id, status) {
        patchTask(id, (task) => ({
          status,
          completedAt: status === 'done' ? (task.status === 'done' && task.completedAt ? task.completedAt : nowIso()) : null,
        }));
      },

      postponeTask(id, date) {
        patchTask(id, (task) => ({
          dueDate: date,
          status: task.status === 'done' ? 'todo' : task.status,
          completedAt: null,
          reminderFiredAt: null,
          postponedCount: (task.postponedCount ?? 0) + 1,
        }));
      },

      toggleSubtask(taskId, subtaskId) {
        patchTask(taskId, (task) => ({
          subtasks: task.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
        }));
      },

      quickAddTask(title, date) {
        const clean = title.trim();
        if (!clean) return;
        const now = nowIso();
        const task: Task = {
          id: uid('task'),
          title: clean,
          notes: undefined,
          priority: 'media',
          category: undefined,
          tags: [],
          subtasks: [],
          goalId: null,
          milestoneId: null,
          dueDate: date,
          dueTime: null,
          reminderMin: null,
          reminderFiredAt: null,
          status: 'todo',
          completedAt: null,
          createdAt: now,
          updatedAt: now,
          postponedCount: 0,
          seriesId: null,
          occurrenceDate: null,
        };
        commit((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
      },

      addGoal(draft) {
        const title = draft.title.trim();
        if (!title) return null;
        const now = nowIso();
        const id = uid('goal');
        const goal: Goal = {
          id,
          title,
          description: draft.description.trim() || undefined,
          category: draft.category,
          horizon: draft.horizon,
          color: draft.color,
          targetDate: draft.targetDate || null,
          status: 'active',
          milestones: [],
          history: [{ id: uid('ev'), date: now, text: `Meta creada: ${title}`, kind: 'created' }],
          createdAt: now,
          completedAt: null,
        };
        commit((prev) => ({ ...prev, goals: [...prev.goals, goal] }));
        return id;
      },

      updateGoal(id, draft) {
        const title = draft.title.trim();
        if (!title) return;
        commit((prev) => ({
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === id
              ? {
                  ...g,
                  title,
                  description: draft.description.trim() || undefined,
                  category: draft.category,
                  horizon: draft.horizon,
                  color: draft.color,
                  targetDate: draft.targetDate || null,
                }
              : g,
          ),
        }));
      },

      deleteGoal(id) {
        commit((prev) => ({
          ...prev,
          goals: prev.goals.filter((g) => g.id !== id),
          tasks: prev.tasks.map((t) => (t.goalId === id ? { ...t, goalId: null, milestoneId: null } : t)),
        }));
      },

      toggleMilestone(goalId, milestoneId) {
        commit((prev) => {
          const goal = prev.goals.find((g) => g.id === goalId);
          const milestone = goal?.milestones.find((m) => m.id === milestoneId);
          if (!goal || !milestone) return prev;
          const hasLinkedTasks = prev.tasks.some((t) => t.goalId === goalId && t.milestoneId === milestoneId);
          if (hasLinkedTasks) return prev; // driven by its tasks
          const now = nowIso();
          const done = !milestone.done;
          return {
            ...prev,
            goals: prev.goals.map((g) =>
              g.id === goalId
                ? {
                    ...g,
                    milestones: g.milestones.map((m) =>
                      m.id === milestoneId ? { ...m, done, completedAt: done ? now : null } : m,
                    ),
                    history: [
                      ...g.history,
                      {
                        id: uid('ev'),
                        kind: 'milestone' as const,
                        date: now,
                        text: done ? `Hito completado: ${milestone.title}` : `Hito reabierto: ${milestone.title}`,
                      },
                    ],
                  }
                : g,
            ),
          };
        });
      },

      addMilestone(goalId, title) {
        const clean = title.trim();
        if (!clean) return;
        commit((prev) => ({
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === goalId
              ? { ...g, milestones: [...g.milestones, { id: uid('ms'), title: clean, done: false, completedAt: null }] }
              : g,
          ),
        }));
      },

      removeMilestone(goalId, milestoneId) {
        commit((prev) => {
          const goal = prev.goals.find((g) => g.id === goalId);
          if (!goal) return prev;
          const milestone = goal.milestones.find((m) => m.id === milestoneId);
          return {
            ...prev,
            goals: prev.goals.map((g) =>
              g.id === goalId
                ? {
                    ...g,
                    milestones: g.milestones.filter((m) => m.id !== milestoneId),
                    history: milestone
                      ? [
                          ...g.history,
                          {
                            id: uid('ev'),
                            kind: 'note' as const,
                            date: nowIso(),
                            text: `Hito eliminado: ${milestone.title}`,
                          },
                        ]
                      : g.history,
                  }
                : g,
            ),
            tasks: prev.tasks.map((t) =>
              t.goalId === goalId && t.milestoneId === milestoneId ? { ...t, milestoneId: null } : t,
            ),
          };
        });
      },

      addGoalNote(goalId, text) {
        const clean = text.trim();
        if (!clean) return;
        commit((prev) => ({
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === goalId
              ? {
                  ...g,
                  history: [
                    ...g.history,
                    { id: uid('ev'), kind: 'note' as const, date: nowIso(), text: clean },
                  ],
                }
              : g,
          ),
        }));
      },

      addHabit(draft) {
        const name = draft.name.trim();
        if (!name) return;
        const now = nowIso();
        const recurrence = normalizeRecurrence({
          ...draft.recurrence,
          startDate: draft.recurrence.startDate || todayRef.current,
        });
        const habit: Habit = {
          id: uid('habit'),
          name,
          note: draft.note.trim() || undefined,
          color: draft.color,
          recurrence,
          completions: {},
          createdAt: now,
          archived: false,
        };
        commit((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
      },

      updateHabit(id, draft) {
        const name = draft.name.trim();
        if (!name) return;
        commit((prev) => ({
          ...prev,
          habits: prev.habits.map((h) => {
            if (h.id !== id) return h;
            return {
              ...h,
              name,
              note: draft.note.trim() || undefined,
              color: draft.color,
              recurrence: normalizeRecurrence({
                ...draft.recurrence,
                startDate: draft.recurrence.startDate || h.recurrence.startDate,
              }),
            };
          }),
        }));
      },

      deleteHabit(id) {
        commit((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
      },

      toggleHabitDate(habitId, date) {
        if (date > todayRef.current) return;
        commit((prev) => {
          const habit = prev.habits.find((h) => h.id === habitId);
          if (!habit) return prev;
          const completions = { ...habit.completions };
          if (completions[date]) delete completions[date];
          else completions[date] = nowIso();
          return { ...prev, habits: prev.habits.map((h) => (h.id === habitId ? { ...h, completions } : h)) };
        });
      },

      addSeries(draft) {
        const title = draft.title.trim();
        if (!title) return;
        const startDate = draft.recurrence.startDate || todayRef.current;
        const series = buildSeries(
          { ...draft, title, recurrence: normalizeRecurrence({ ...draft.recurrence, startDate }) },
          todayRef.current,
          nowIso(),
        );
        commit((prev) => ({ ...prev, series: [...prev.series, series] }));
      },

      updateSeries(id, draft) {
        const title = draft.title.trim();
        if (!title) return;
        commit((prev) => applySeriesUpdate(prev, id, { ...draft, title }, todayRef.current, nowIso()));
      },

      deleteSeries(id) {
        commit((prev) => {
          const withoutPending = removeSeriesPending(prev, id, todayRef.current, false);
          return { ...withoutPending, series: withoutPending.series.filter((s) => s.id !== id) };
        });
      },

      toggleSeriesActive(id) {
        commit((prev) => {
          const target = prev.series.find((s) => s.id === id);
          if (!target) return prev;
          const activating = !target.active;
          const series = prev.series.map((s) => (s.id === id ? { ...s, active: activating } : s));
          if (activating) return { ...prev, series };
          const tasks = prev.tasks.filter(
            (t) =>
              !(
                t.seriesId === id &&
                t.status !== 'done' &&
                (t.occurrenceDate ?? '') >= todayRef.current
              ),
          );
          return { ...prev, series, tasks };
        });
      },

      captureInbox(title) {
        const clean = title.trim();
        if (!clean) return;
        const now = nowIso();
        const task: Task = {
          id: uid('task'),
          title: clean,
          notes: undefined,
          priority: 'media',
          category: undefined,
          tags: [],
          subtasks: [],
          goalId: null,
          milestoneId: null,
          dueDate: null,
          dueTime: null,
          reminderMin: null,
          reminderFiredAt: null,
          status: 'todo',
          completedAt: null,
          createdAt: now,
          updatedAt: now,
          postponedCount: 0,
          seriesId: null,
          occurrenceDate: null,
        };
        commit((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
      },

      assignInbox(taskId, date) {
        patchTask(taskId, { dueDate: date, reminderFiredAt: null });
      },

      markReminderFired(ids) {
        if (!ids.length) return;
        const now = nowIso();
        commit((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (ids.includes(t.id) ? { ...t, reminderFiredAt: now } : t)),
        }));
      },

      updateSettings(patch) {
        setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
      },

      resetAll() {
        setState(emptyState());
      },

      loadDemo() {
        const day = todayRef.current;
        setState(createDemoState(day, nowIso()));
      },

      replaceState(next) {
        const day = todayRef.current;
        setState(reconcileState(ensureSeriesInstances(next, day, nowIso()), nowIso()));
      },
    };
  }, [commit]);

  return { state, today, actions };
}

// Re-exported helpers so views can share one import point if needed.
export { startOfWeek };
export type { Priority, TaskSeries };
