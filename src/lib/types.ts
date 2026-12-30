export type Priority = 'alta' | 'media' | 'baja';
export type TaskStatus = 'todo' | 'doing' | 'done';
export type GoalHorizon = 'corto' | 'mediano' | 'largo';
export type GoalColor = 'violet' | 'green' | 'amber' | 'rose' | 'blue';
export type GoalStatus = 'active' | 'done';
export type ThemeMode = 'light' | 'dark' | 'system';
export type HabitColor = 'violet' | 'green' | 'amber' | 'rose' | 'blue';

/**
 * Recurrence rule. All dates are local calendar days in `YYYY-MM-DD`.
 */
export interface Recurrence {
  kind: 'daily' | 'weekly' | 'monthly';
  /** Every N days / weeks / months. */
  interval: number;
  /** ISO weekdays (1 = lunes … 7 = domingo) for weekly rules. */
  daysOfWeek?: number[];
  /** Preferred day of month (1-31, clamped to shorter months) for monthly rules. */
  monthDay?: number;
  /** First day the rule can occur. */
  startDate: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  priority: Priority;
  category?: string;
  tags: string[];
  subtasks: Subtask[];
  goalId?: string | null;
  milestoneId?: string | null;
  /** null / undefined means the task lives in the Inbox. */
  dueDate?: string | null;
  dueTime?: string | null;
  /** Minutes before due time (0 = at the time). null = no reminder. */
  reminderMin?: number | null;
  reminderFiredAt?: string | null;
  status: TaskStatus;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  postponedCount?: number;
  /** Generated occurrences keep a link to their series for history and edits. */
  seriesId?: string | null;
  occurrenceDate?: string | null;
}

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
  completedAt?: string | null;
}

export interface GoalEvent {
  id: string;
  date: string;
  text: string;
  kind: 'created' | 'milestone' | 'note' | 'completed' | 'reopened';
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  category: string;
  horizon: GoalHorizon;
  color: GoalColor;
  targetDate?: string | null;
  status: GoalStatus;
  milestones: Milestone[];
  history: GoalEvent[];
  createdAt: string;
  completedAt?: string | null;
}

export interface Habit {
  id: string;
  name: string;
  note?: string;
  color: HabitColor;
  recurrence: Recurrence;
  /** date (YYYY-MM-DD) -> ISO datetime when it was checked. */
  completions: Record<string, string>;
  createdAt: string;
  archived?: boolean;
}

export interface TaskSeries {
  id: string;
  title: string;
  notes?: string;
  priority: Priority;
  category?: string;
  tags: string[];
  subtasks: { id: string; title: string }[];
  goalId?: string | null;
  milestoneId?: string | null;
  dueTime?: string | null;
  reminderMin?: number | null;
  recurrence: Recurrence;
  active: boolean;
  skippedDates?: string[];
  createdAt: string;
}

export interface Settings {
  name: string;
  theme: ThemeMode;
}

export interface MomentumState {
  version: 1;
  tasks: Task[];
  habits: Habit[];
  goals: Goal[];
  series: TaskSeries[];
  settings: Settings;
  seeded: boolean;
}

export interface TaskDraft {
  title: string;
  notes: string;
  priority: Priority;
  category: string;
  tags: string[];
  subtasks: { id?: string; title: string; done?: boolean }[];
  goalId: string | null;
  milestoneId: string | null;
  dueDate: string | null;
  dueTime: string | null;
  reminderMin: number | null;
  recurrence: Recurrence | null;
}

export interface SeriesDraft {
  title: string;
  notes: string;
  priority: Priority;
  category: string;
  tags: string[];
  subtasks: { id?: string; title: string }[];
  goalId: string | null;
  milestoneId: string | null;
  dueTime: string | null;
  reminderMin: number | null;
  recurrence: Recurrence;
  active: boolean;
}

export interface GoalDraft {
  title: string;
  description: string;
  category: string;
  horizon: GoalHorizon;
  color: GoalColor;
  targetDate: string | null;
}

export interface HabitDraft {
  name: string;
  note: string;
  color: HabitColor;
  recurrence: Recurrence;
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
};

export const HORIZON_LABEL: Record<GoalHorizon, string> = {
  corto: 'Corto plazo',
  mediano: 'Mediano plazo',
  largo: 'Largo plazo',
};

export const CATEGORIES = ['Trabajo', 'Personal', 'Salud', 'Estudio', 'Finanzas', 'Hogar', 'Social'];

export const GOAL_COLORS: GoalColor[] = ['violet', 'green', 'amber', 'rose', 'blue'];
export const HABIT_COLORS: HabitColor[] = ['green', 'violet', 'amber', 'blue', 'rose'];

export const REMINDER_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Sin recordatorio' },
  { value: 0, label: 'A la hora' },
  { value: 10, label: '10 minutos antes' },
  { value: 30, label: '30 minutos antes' },
  { value: 60, label: '1 hora antes' },
  { value: 1440, label: '1 día antes' },
];
