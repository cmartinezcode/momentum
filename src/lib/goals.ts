import { uid } from './date';
import type { Goal, GoalEvent, Milestone, MomentumState, Task } from './types';

export interface GoalUnit {
  id: string;
  title: string;
  kind: 'milestone' | 'task';
  progress: number;
  done: boolean;
  tasks?: Task[];
  tasksDone?: number;
  milestone?: Milestone;
  task?: Task;
}

export interface GoalBreakdown {
  units: GoalUnit[];
  progress: number;
  pct: number;
  completed: boolean;
  milestoneCount: number;
  milestonesDone: number;
  tasksCount: number;
  tasksDone: number;
  nextUnit: GoalUnit | null;
}

function isDone(task: Task): boolean {
  return task.status === 'done';
}

/**
 * Progress is computed automatically:
 *  - A milestone with linked tasks advances per completed task.
 *  - A milestone without tasks counts as one unit when checked.
 *  - Standalone tasks linked to the goal count as one unit each.
 */
export function goalBreakdown(goal: Goal, allTasks: Task[]): GoalBreakdown {
  const linked = allTasks.filter((t) => t.goalId === goal.id);
  const milestoneIds = new Set(goal.milestones.map((m) => m.id));
  const units: GoalUnit[] = [];

  for (const milestone of goal.milestones) {
    const tasks = linked.filter((t) => t.milestoneId === milestone.id);
    if (tasks.length > 0) {
      const tasksDone = tasks.filter(isDone).length;
      const progress = tasksDone / tasks.length;
      units.push({
        id: milestone.id,
        title: milestone.title,
        kind: 'milestone',
        progress,
        done: progress >= 1,
        tasks,
        tasksDone,
        milestone,
      });
    } else {
      units.push({
        id: milestone.id,
        title: milestone.title,
        kind: 'milestone',
        progress: milestone.done ? 1 : 0,
        done: milestone.done,
        milestone,
      });
    }
  }

  for (const task of linked) {
    if (task.milestoneId && milestoneIds.has(task.milestoneId)) continue;
    units.push({
      id: task.id,
      title: task.title,
      kind: 'task',
      progress: isDone(task) ? 1 : 0,
      done: isDone(task),
      task,
    });
  }

  const total = units.length;
  const sum = units.reduce((acc, u) => acc + u.progress, 0);
  const completed = total > 0 && units.every((u) => u.done);
  return {
    units,
    progress: total > 0 ? sum / total : 0,
    pct: total > 0 ? Math.min(100, Math.round((sum / total) * 100)) : 0,
    completed,
    milestoneCount: goal.milestones.length,
    milestonesDone: goal.milestones.filter((m) => units.find((u) => u.id === m.id)?.done).length,
    tasksCount: linked.length,
    tasksDone: linked.filter(isDone).length,
    nextUnit: units.find((u) => !u.done) ?? null,
  };
}

export function goalProgress(goal: Goal, tasks: Task[]): number {
  return goalBreakdown(goal, tasks).pct;
}

/** Days left until target date (negative if overdue). */
export function daysToTarget(goal: Goal, today: string): number | null {
  if (!goal.targetDate) return null;
  const a = Date.UTC(...(today.split('-').map(Number) as [number, number, number]));
  const b = Date.UTC(...(goal.targetDate.split('-').map(Number) as [number, number, number]));
  return Math.round((b - a) / 86_400_000);
}

function newEvent(kind: GoalEvent['kind'], text: string, date: string): GoalEvent {
  return { id: uid('ev'), kind, text, date };
}

/**
 * Keeps goals, milestones and linked tasks coherent after any change:
 *  - Cleans broken goal/milestone links.
 *  - Derives milestone state from linked tasks and records milestone history.
 *  - Completes or reopens the goal when every unit is done / pending again.
 */
export function reconcileState(state: MomentumState, now: string): MomentumState {
  let changed = false;
  const goalsById = new Map(state.goals.map((g) => [g.id, g]));
  const milestoneMap = new Map<string, Set<string>>();
  for (const g of state.goals) milestoneMap.set(g.id, new Set(g.milestones.map((m) => m.id)));

  const tasks = state.tasks.map((task) => {
    if (!task.goalId) return task;
    const goal = goalsById.get(task.goalId);
    if (!goal) {
      changed = true;
      return { ...task, goalId: null, milestoneId: null };
    }
    if (task.milestoneId && !milestoneMap.get(goal.id)?.has(task.milestoneId)) {
      changed = true;
      return { ...task, milestoneId: null };
    }
    return task;
  });

  const goals = state.goals.map((goal) => {
    let g = goal;
    let goalChanged = false;

    // Milestones with linked tasks follow their tasks automatically.
    const linkedToGoal = tasks.filter((t) => t.goalId === goal.id);
    if (linkedToGoal.length > 0) {
      const milestones = goal.milestones.map((m) => {
        const linked = linkedToGoal.filter((t) => t.milestoneId === m.id);
        if (linked.length === 0) return m;
        const allDone = linked.every(isDone);
        if (m.done === allDone) return m;
        goalChanged = true;
        const events: GoalEvent[] = [
          ...(g.history ?? []),
          newEvent(
            'milestone',
            allDone ? `Hito completado: ${m.title}` : `Hito reabierto: ${m.title}`,
            now,
          ),
        ];
        g = { ...g, history: events };
        return { ...m, done: allDone, completedAt: allDone ? now : null };
      });
      if (goalChanged) g = { ...g, milestones };
    }

    const breakdown = goalBreakdown(g, tasks);
    if (breakdown.completed && g.status !== 'done') {
      g = {
        ...g,
        status: 'done',
        completedAt: now,
        history: [
          ...g.history,
          newEvent('completed', `¡Meta completada! ${g.title}`, now),
        ],
      };
      goalChanged = true;
    } else if (!breakdown.completed && g.status === 'done') {
      g = {
        ...g,
        status: 'active',
        completedAt: null,
        history: [
          ...g.history,
          newEvent('reopened', 'Meta reabierta: aún quedan pasos pendientes', now),
        ],
      };
      goalChanged = true;
    }

    if (goalChanged) changed = true;
    return g;
  });

  return changed ? { ...state, tasks, goals } : state;
}

export function goalColorHex(color: Goal['color']): string {
  switch (color) {
    case 'green':
      return 'var(--green)';
    case 'amber':
      return 'var(--amber)';
    case 'rose':
      return 'var(--rose)';
    case 'blue':
      return 'var(--blue)';
    default:
      return 'var(--primary)';
  }
}
