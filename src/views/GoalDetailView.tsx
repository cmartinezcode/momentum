import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Flag,
  History,
  ListChecks,
  MessageSquarePlus,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { formatEventDate, formatLongDate, formatShortDate } from '../lib/date';
import { daysToTarget, goalBreakdown } from '../lib/goals';
import { comparePendingTasks } from '../lib/selectors';
import { useApp } from '../lib/store';
import { HORIZON_LABEL, type GoalEvent } from '../lib/types';
import EmptyState from '../components/EmptyState';
import ProgressRing from '../components/ProgressRing';
import TaskItem from '../components/TaskItem';

interface GoalDetailViewProps {
  goalId: string;
}

const EVENT_ICON: Record<GoalEvent['kind'], typeof Target> = {
  created: Target,
  milestone: Flag,
  note: MessageSquarePlus,
  completed: Sparkles,
  reopened: Clock,
};

export default function GoalDetailView({ goalId }: GoalDetailViewProps) {
  const { state, today, actions, ui } = useApp();
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [note, setNote] = useState('');

  const goal = state.goals.find((g) => g.id === goalId);
  const linked = useMemo(
    () =>
      state.tasks
        .filter((t) => t.goalId === goalId)
        .sort((a, b) => {
          const ad = a.status === 'done' ? 1 : 0;
          const bd = b.status === 'done' ? 1 : 0;
          if (ad !== bd) return ad - bd;
          return comparePendingTasks(a, b);
        }),
    [state.tasks, goalId],
  );

  if (!goal) {
    return (
      <div className="view goal-detail-view">
        <a className="back-link" href="#/metas">
          <ArrowLeft size={15} aria-hidden="true" /> Volver a metas
        </a>
        <div className="panel panel-empty">
          <EmptyState
            icon={Target}
            title="Esta meta ya no existe"
            description="Puede que la hayas eliminado o que el enlace esté incompleto. Tus tareas siguen guardadas en Tareas."
            action={
              <a className="btn btn-primary" href="#/metas">
                Ir a mis metas
              </a>
            }
          />
        </div>
      </div>
    );
  }

  const breakdown = goalBreakdown(goal, state.tasks);
  const done = goal.status === 'done';
  const pendingLinked = linked.filter((t) => t.status !== 'done');
  const doneLinked = linked.filter((t) => t.status === 'done');
  const next = breakdown.nextUnit;
  const nextMilestoneId = next?.kind === 'milestone' ? next.id : null;
  const history = [...goal.history].sort((a, b) => b.date.localeCompare(a.date));

  const targetDays = goal.targetDate ? daysToTarget(goal, today) : null;
  let deadlineText = '';
  if (goal.targetDate) {
    if (done) deadlineText = `Cumplida el ${formatShortDate(goal.completedAt ? goal.completedAt.slice(0, 10) : today, today)}`;
    else if (targetDays != null && targetDays < 0) deadlineText = `La fecha objetivo venció hace ${Math.abs(targetDays)} días`;
    else if (targetDays === 0) deadlineText = 'La fecha objetivo es hoy';
    else if (targetDays === 1) deadlineText = 'Queda 1 día para la fecha objetivo';
    else deadlineText = `Quedan ${targetDays} días · ${formatLongDate(goal.targetDate, today)}`;
  }

  const handleAddMilestone = (event: FormEvent) => {
    event.preventDefault();
    const clean = milestoneTitle.trim();
    if (!clean) return;
    actions.addMilestone(goal.id, clean);
    setMilestoneTitle('');
    ui.toast('Hito añadido a la meta', { tone: 'success' });
  };

  const handleRemoveMilestone = (milestoneId: string, title: string) => {
    ui.confirm({
      title: 'Eliminar hito',
      message: `«${title}» se quitará de la meta. Las tareas vinculadas se conservarán, pero quedarán sin hito asignado.`,
      confirmLabel: 'Eliminar hito',
      tone: 'danger',
      onConfirm: () => {
        actions.removeMilestone(goal.id, milestoneId);
        ui.toast('Hito eliminado');
      },
    });
  };

  const handleAddNote = (event: FormEvent) => {
    event.preventDefault();
    const clean = note.trim();
    if (!clean) return;
    actions.addGoalNote(goal.id, clean);
    setNote('');
    ui.toast('Avance registrado en el historial', { tone: 'success' });
  };

  const handleDeleteGoal = () => {
    ui.confirm({
      title: 'Eliminar meta',
      message: `Se eliminará «${goal.title}» y su historial de avances. Las tareas vinculadas se conservarán sin meta asignada.`,
      confirmLabel: 'Eliminar meta',
      tone: 'danger',
      onConfirm: () => {
        actions.deleteGoal(goal.id);
        ui.navigate('metas');
        ui.toast('Meta eliminada. Sus tareas siguen en tu lista.');
      },
    });
  };

  return (
    <div className={`view goal-detail-view color-${goal.color}`}>
      <nav className="breadcrumb" aria-label="Migas de pan">
        <a href="#/metas" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> Metas
        </a>
        <ChevronRight size={14} aria-hidden="true" className="breadcrumb-sep" />
        <span aria-current="page">{goal.title}</span>
      </nav>

      <section className={`goal-hero card ${done ? 'is-done' : ''}`}>
        <div className="goal-hero-copy">
          <div className="goal-card-tags">
            <span className="goal-area">
              <span className="goal-area-dot" aria-hidden="true" />
              {goal.category}
            </span>
            <span className="goal-horizon">
              <Flag size={12} aria-hidden="true" /> {HORIZON_LABEL[goal.horizon]}
            </span>
            <span className={`goal-state-badge ${done ? 'is-done' : 'is-active'}`}>
              {done ? <CheckCircle2 size={13} aria-hidden="true" /> : <Sparkles size={13} aria-hidden="true" />}
              {done ? 'Meta completada' : 'En curso'}
            </span>
          </div>
          <h1 className="goal-hero-title">{goal.title}</h1>
          {goal.description && <p className="goal-hero-desc">{goal.description}</p>}
          <div className="goal-hero-meta">
            {goal.targetDate && (
              <span className={`deadline-pill ${targetDays != null && targetDays < 0 && !done ? 'tone-over' : targetDays != null && targetDays <= 7 && !done ? 'tone-soon' : 'tone-normal'}`}>
                <CalendarDays size={14} aria-hidden="true" /> {deadlineText}
              </span>
            )}
            <span className="goal-hero-created">Creada el {formatShortDate(goal.createdAt.slice(0, 10), today)}</span>
          </div>
          <div className="goal-hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                ui.openTaskForm({
                  defaults: { goalId: goal.id, milestoneId: nextMilestoneId, dueDate: today },
                })
              }
            >
              <Plus size={16} aria-hidden="true" /> Añadir tarea vinculada
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => ui.openGoalForm(goal)}>
              <Pencil size={15} aria-hidden="true" /> Editar meta
            </button>
            <button type="button" className="btn btn-ghost icon-btn-danger" onClick={handleDeleteGoal}>
              <Trash2 size={15} aria-hidden="true" /> Eliminar
            </button>
          </div>
        </div>

        <div className="goal-hero-progress">
          <ProgressRing value={breakdown.pct} size={132} stroke={10} tone={done ? 'green' : 'primary'} label={`${breakdown.pct}% de la meta completado`}>
            <span className="goal-hero-ring-value">
              {breakdown.pct}
              <small>%</small>
            </span>
          </ProgressRing>
          <p className="goal-hero-progress-label">Progreso de la meta</p>
          <p className="goal-hero-progress-sub">
            {breakdown.units.filter((u) => u.done).length} de {breakdown.units.length} pasos · {breakdown.tasksDone} de{' '}
            {breakdown.tasksCount} tareas
          </p>
        </div>
      </section>

      <div className="goal-detail-grid">
        <div className="goal-detail-main">
          <section className="panel goal-milestones-panel" aria-labelledby="milestones-title">
            <header className="section-head">
              <div>
                <p className="section-eyebrow">El camino</p>
                <h2 id="milestones-title" className="section-title">
                  Hitos <span className="section-count">{goal.milestones.length}</span>
                </h2>
              </div>
              <p className="section-hint">Un hito con tareas avanza solo al completarlas.</p>
            </header>

            {goal.milestones.length === 0 ? (
              <div className="inline-empty">
                <Flag size={19} aria-hidden="true" />
                <div>
                  <p className="inline-empty-title">Divide la meta en hitos manejables</p>
                  <p className="inline-empty-desc">Por ejemplo: investigación, borrador, revisión y entrega. Después vincula tareas a cada uno.</p>
                </div>
              </div>
            ) : (
              <ol className="milestone-list">
                {goal.milestones.map((milestone, index) => {
                  const milestoneTasks = linked.filter((t) => t.milestoneId === milestone.id);
                  const unit = breakdown.units.find((u) => u.id === milestone.id && u.kind === 'milestone');
                  const hasTasks = milestoneTasks.length > 0;
                  const isDone = Boolean(unit?.done);
                  return (
                    <li key={milestone.id} className={`milestone-item ${isDone ? 'is-done' : ''} ${hasTasks ? 'has-tasks' : ''}`}>
                      <div className="milestone-rail" aria-hidden="true">
                        <span className="milestone-index">{isDone ? <Check size={14} strokeWidth={3} /> : index + 1}</span>
                        {index < goal.milestones.length - 1 && <span className="milestone-line" />}
                      </div>
                      <div className="milestone-body">
                        <div className="milestone-head">
                          <div className="milestone-title-wrap">
                            <button
                              type="button"
                              className={`milestone-toggle ${isDone ? 'is-checked' : ''}`}
                              disabled={hasTasks}
                              aria-pressed={isDone}
                              aria-label={
                                hasTasks
                                  ? `«${milestone.title}» se completa automáticamente con sus tareas`
                                  : isDone
                                    ? `Marcar «${milestone.title}» como pendiente`
                                    : `Completar «${milestone.title}»`
                              }
                              title={hasTasks ? 'Se completa al terminar sus tareas' : 'Marcar hito'}
                              onClick={() => actions.toggleMilestone(goal.id, milestone.id)}
                            >
                              <Check size={14} strokeWidth={3.2} aria-hidden="true" />
                            </button>
                            <h3 className="milestone-title">{milestone.title}</h3>
                          </div>
                          <div className="milestone-tools">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() =>
                                ui.openTaskForm({
                                  defaults: { goalId: goal.id, milestoneId: milestone.id, dueDate: today },
                                })
                              }
                            >
                              <Plus size={14} aria-hidden="true" /> Tarea
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-sm icon-btn-danger"
                              aria-label={`Eliminar hito ${milestone.title}`}
                              title="Eliminar hito"
                              onClick={() => handleRemoveMilestone(milestone.id, milestone.title)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {hasTasks ? (
                          <>
                            <div className="milestone-progress-row">
                              <span className="milestone-progress-text">
                                {unit?.tasksDone ?? 0} de {milestoneTasks.length} tareas completadas
                              </span>
                              <div className="bar milestone-bar" aria-hidden="true">
                                <span style={{ width: `${Math.round((unit?.progress ?? 0) * 100)}%` }} />
                              </div>
                              <span className="milestone-progress-pct">{Math.round((unit?.progress ?? 0) * 100)}%</span>
                            </div>
                            <ul className="milestone-tasks">
                              {milestoneTasks.map((task) => (
                                <li key={task.id} className={task.status === 'done' ? 'is-done' : ''}>
                                  <button
                                    type="button"
                                    className={`mini-check ${task.status === 'done' ? 'is-checked' : ''}`}
                                    role="checkbox"
                                    aria-checked={task.status === 'done'}
                                    aria-label={task.status === 'done' ? `Reabrir «${task.title}»` : `Completar «${task.title}»`}
                                    onClick={() => actions.toggleTask(task.id)}
                                  >
                                    <Check size={11} strokeWidth={3.2} aria-hidden="true" />
                                  </button>
                                  <button type="button" className="milestone-task-title" onClick={() => ui.openTaskForm({ task })}>
                                    {task.title}
                                  </button>
                                  {task.dueDate && (
                                    <span className="milestone-task-date">{formatShortDate(task.dueDate, today)}</span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : (
                          <p className="milestone-hint">
                            {isDone
                              ? 'Hito marcado como completado.'
                              : 'Sin tareas vinculadas. Puedes marcarlo a mano o añadirle tareas para que avance solo.'}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <form className="inline-add-form" onSubmit={handleAddMilestone}>
              <label htmlFor="new-milestone" className="sr-only">
                Nuevo hito
              </label>
              <input
                id="new-milestone"
                className="input"
                placeholder="Añadir un hito: «Preparar presentación», «Ahorrar 300 €»…"
                value={milestoneTitle}
                onChange={(event) => setMilestoneTitle(event.target.value)}
                maxLength={120}
              />
              <button type="submit" className="btn btn-soft" disabled={!milestoneTitle.trim()}>
                <Plus size={15} aria-hidden="true" /> Añadir hito
              </button>
            </form>
          </section>

          <section className="panel goal-tasks-panel" aria-labelledby="goal-tasks-title">
            <header className="section-head">
              <div>
                <p className="section-eyebrow">Acciones que suman</p>
                <h2 id="goal-tasks-title" className="section-title">
                  Tareas vinculadas <span className="section-count">{linked.length}</span>
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() =>
                  ui.openTaskForm({
                    defaults: { goalId: goal.id, milestoneId: nextMilestoneId, dueDate: today },
                  })
                }
              >
                <Plus size={14} aria-hidden="true" /> Nueva tarea
              </button>
            </header>

            {linked.length === 0 ? (
              <div className="inline-empty">
                <ListChecks size={19} aria-hidden="true" />
                <div>
                  <p className="inline-empty-title">Esta meta todavía no tiene tareas</p>
                  <p className="inline-empty-desc">Crea una tarea vinculada y elige su hito. Aparecerá en Mi día y hará avanzar la meta automáticamente.</p>
                </div>
              </div>
            ) : (
              <>
                {pendingLinked.length > 0 && (
                  <div className="goal-task-group">
                    <p className="goal-task-group-label">Pendientes · {pendingLinked.length}</p>
                    <ul className="task-list">
                      {pendingLinked.map((task) => {
                        const milestone = goal.milestones.find((m) => m.id === task.milestoneId);
                        return (
                          <TaskItem
                            key={task.id}
                            task={task}
                            showDate
                            showGoal={false}
                            className={milestone ? 'has-goal-milestone' : ''}
                          />
                        );
                      })}
                    </ul>
                  </div>
                )}
                {doneLinked.length > 0 && (
                  <div className="goal-task-group">
                    <p className="goal-task-group-label">Completadas · {doneLinked.length}</p>
                    <ul className="task-list task-list-muted">
                      {doneLinked.map((task) => (
                        <TaskItem key={task.id} task={task} showDate showGoal={false} />
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <aside className="goal-detail-side">
          {!done && (
            <section className="panel goal-next-panel">
              <p className="section-eyebrow">Ahora mismo</p>
              <h2 className="section-title section-title-sm">Tu siguiente paso</h2>
              {next ? (
                <>
                  <div className="next-step-card">
                    <span className="next-step-icon" aria-hidden="true">
                      {next.kind === 'milestone' ? <Flag size={17} /> : <ListChecks size={17} />}
                    </span>
                    <div>
                      <p className="next-step-title">{next.title}</p>
                      <p className="next-step-sub">
                        {next.kind === 'milestone'
                          ? next.tasks && next.tasks.length > 0
                            ? `Hito · ${next.tasksDone} de ${next.tasks.length} tareas hechas`
                            : 'Hito sin tareas vinculadas'
                          : 'Tarea vinculada a esta meta'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    onClick={() =>
                      ui.openTaskForm({
                        defaults: { goalId: goal.id, milestoneId: nextMilestoneId, dueDate: today },
                      })
                    }
                  >
                    <Plus size={15} aria-hidden="true" /> Planificar el siguiente paso
                  </button>
                </>
              ) : (
                <>
                  <p className="goal-next-empty">Aún no hay pasos definidos. Empieza añadiendo un hito o una tarea.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    onClick={() =>
                      ui.openTaskForm({
                        defaults: { goalId: goal.id, dueDate: today },
                      })
                    }
                  >
                    <Plus size={15} aria-hidden="true" /> Crear primera tarea
                  </button>
                </>
              )}
              <div className="goal-connection-note">
                <Target size={16} aria-hidden="true" />
                <p>
                  Cada tarea que completas aquí cuenta para esta meta. No necesitas hacer nada más: el progreso se actualiza solo.
                </p>
              </div>
            </section>
          )}

          <section className="panel goal-history-panel" aria-labelledby="goal-history-title">
            <header className="section-head">
              <div>
                <p className="section-eyebrow">Cómo ha ido creciendo</p>
                <h2 id="goal-history-title" className="section-title section-title-sm">
                  <History size={17} aria-hidden="true" /> Historial de avances
                </h2>
              </div>
            </header>

            <form className="history-note-form" onSubmit={handleAddNote}>
              <label htmlFor="goal-note" className="sr-only">
                Registrar un avance
              </label>
              <textarea
                id="goal-note"
                className="textarea"
                rows={2}
                placeholder="Registra un avance, una decisión o una idea…"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={400}
              />
              <button type="submit" className="btn btn-soft btn-sm" disabled={!note.trim()}>
                <Send size={14} aria-hidden="true" /> Registrar avance
              </button>
            </form>

            {history.length === 0 ? (
              <p className="goal-next-empty">Los avances que registres aparecerán aquí.</p>
            ) : (
              <ol className="history-list">
                {history.map((event) => {
                  const Icon = EVENT_ICON[event.kind] ?? Circle;
                  return (
                    <li key={event.id} className={`history-item history-${event.kind}`}>
                      <span className="history-dot" aria-hidden="true">
                        <Icon size={13} />
                      </span>
                      <div className="history-copy">
                        <p className="history-text">{event.text}</p>
                        <span className="history-date">{formatEventDate(event.date, today)}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
