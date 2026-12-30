import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Circle,
  Flag,
  ListChecks,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { daysToTarget, goalBreakdown } from '../lib/goals';
import { formatShortDate } from '../lib/date';
import { useApp } from '../lib/store';
import { HORIZON_LABEL, type Goal } from '../lib/types';
import EmptyState from '../components/EmptyState';
import ProgressRing from '../components/ProgressRing';
import ViewHeader from '../components/ViewHeader';

type GoalFilter = 'active' | 'done' | 'all';

function deadlineLabel(goal: Goal, today: string): { text: string; tone: 'normal' | 'soon' | 'over' | 'done' } | null {
  if (!goal.targetDate) return null;
  if (goal.status === 'done') return { text: `Cumplida · ${formatShortDate(goal.completedAt ? goal.completedAt.slice(0, 10) : goal.targetDate, today)}`, tone: 'done' };
  const days = daysToTarget(goal, today);
  if (days == null) return null;
  if (days < 0) return { text: `Venció hace ${Math.abs(days)} ${Math.abs(days) === 1 ? 'día' : 'días'}`, tone: 'over' };
  if (days === 0) return { text: 'Vence hoy', tone: 'soon' };
  if (days === 1) return { text: 'Queda 1 día', tone: 'soon' };
  if (days <= 7) return { text: `Quedan ${days} días`, tone: 'soon' };
  return { text: `${formatShortDate(goal.targetDate, today)} · ${days} días`, tone: 'normal' };
}

export default function GoalsView() {
  const { state, today, actions, ui } = useApp();
  const [filter, setFilter] = useState<GoalFilter>('active');

  const items = useMemo(
    () =>
      state.goals.map((goal) => ({
        goal,
        breakdown: goalBreakdown(goal, state.tasks),
        deadline: deadlineLabel(goal, today),
      })),
    [state.goals, state.tasks, today],
  );

  const activeItems = items.filter((i) => i.goal.status === 'active');
  const doneItems = items.filter((i) => i.goal.status === 'done');
  const avgProgress = activeItems.length
    ? Math.round(activeItems.reduce((acc, i) => acc + i.breakdown.pct, 0) / activeItems.length)
    : 0;
  const sortedActive = [...activeItems].sort((a, b) => {
    const da = a.goal.targetDate ?? '9999-99-99';
    const db = b.goal.targetDate ?? '9999-99-99';
    if (da !== db) return da < db ? -1 : 1;
    return a.goal.createdAt.localeCompare(b.goal.createdAt);
  });
  const sortedDone = [...doneItems].sort((a, b) => (b.goal.completedAt ?? '').localeCompare(a.goal.completedAt ?? ''));

  const visible =
    filter === 'active'
      ? sortedActive
      : filter === 'done'
        ? sortedDone
        : [...sortedActive, ...sortedDone];

  const removeGoal = (goal: Goal) => {
    ui.confirm({
      title: 'Eliminar meta',
      message: `Se eliminará «${goal.title}» y su historial de avances. Las tareas vinculadas se conservarán, pero dejarán de estar asociadas a esta meta.`,
      confirmLabel: 'Eliminar meta',
      tone: 'danger',
      onConfirm: () => {
        const snapshot = state;
        actions.deleteGoal(goal.id);
        ui.toast('Meta eliminada. Sus tareas siguen en tu lista.', {
          action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
        });
      },
    });
  };

  const filterDefs: { value: GoalFilter; label: string; count: number }[] = [
    { value: 'active', label: 'En curso', count: activeItems.length },
    { value: 'done', label: 'Completadas', count: doneItems.length },
    { value: 'all', label: 'Todas', count: items.length },
  ];

  return (
    <div className="view goals-view">
      <ViewHeader
        eyebrow="A dónde quieres llegar"
        title="Metas y objetivos"
        subtitle="Tus metas no viven aparte de tus tareas: cada paso que marcas aquí acerca tus objetivos. Divide, avanza y mira cómo crece el progreso."
      >
        <button type="button" className="btn btn-primary" onClick={() => ui.openGoalForm()}>
          <Plus size={16} aria-hidden="true" /> Nueva meta
        </button>
      </ViewHeader>

      <div className="stat-strip card goals-strip">
        <div className="stat-strip-item">
          <span className="stat-strip-label">Metas activas</span>
          <span className="stat-strip-value">
            {activeItems.length} <small>{activeItems.length === 1 ? 'meta' : 'metas'}</small>
          </span>
          <span className="stat-strip-sub">en construcción ahora mismo</span>
        </div>
        <div className="stat-strip-divider" aria-hidden="true" />
        <div className="stat-strip-item">
          <span className="stat-strip-label">Progreso medio</span>
          <span className="stat-strip-value">
            {avgProgress}
            <small>%</small>
          </span>
          <span className="stat-strip-sub">de tus metas en curso</span>
        </div>
        <div className="stat-strip-divider" aria-hidden="true" />
        <div className="stat-strip-item">
          <span className="stat-strip-label">Metas cumplidas</span>
          <span className="stat-strip-value">
            {doneItems.length} <small>en total</small>
          </span>
          <span className="stat-strip-sub">cada una empezó con un primer paso</span>
        </div>
        <div className="stat-strip-divider" aria-hidden="true" />
        <div className="stat-strip-item">
          <span className="stat-strip-label">Tareas vinculadas</span>
          <span className="stat-strip-value">
            {items.reduce((acc, i) => acc + i.breakdown.tasksDone, 0)}
            <small> / {items.reduce((acc, i) => acc + i.breakdown.tasksCount, 0)}</small>
          </span>
          <span className="stat-strip-sub">completadas dentro de tus metas</span>
        </div>
      </div>

      <div className="tabs-row goals-tabs-row">
        <div className="tabs" role="tablist" aria-label="Filtrar metas">
          {filterDefs.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              className={`tab ${filter === f.value ? 'is-active' : ''}`}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
              <span className="tab-count">{f.count}</span>
            </button>
          ))}
        </div>
        <p className="tabs-aside">
          <Sparkles size={14} aria-hidden="true" /> El progreso se calcula automáticamente con hitos y tareas.
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="panel panel-empty">
          {items.length === 0 ? (
            <EmptyState
              tone="lavender"
              icon={Target}
              title="¿Qué quieres conseguir?"
              description="Escribe una meta, divídela en hitos pequeños y vincula tus tareas. Momentum hará el resto: verás cómo cada acción diaria suma."
              action={
                <button type="button" className="btn btn-primary" onClick={() => ui.openGoalForm()}>
                  <Plus size={16} aria-hidden="true" /> Crear mi primera meta
                </button>
              }
            />
          ) : filter === 'active' ? (
            <EmptyState
              tone="green"
              icon={Check}
              title="No tienes metas en curso"
              description="Has completado todo lo que te propusiste. ¿Cuál será el siguiente reto?"
              action={
                <div className="empty-actions">
                  <button type="button" className="btn btn-primary" onClick={() => ui.openGoalForm()}>
                    <Plus size={16} aria-hidden="true" /> Nueva meta
                  </button>
                  <button type="button" className="btn btn-soft" onClick={() => setFilter('done')}>
                    Ver completadas
                  </button>
                </div>
              }
            />
          ) : (
            <EmptyState
              icon={Target}
              title="Aún no hay metas completadas"
              description="Cuando termines todos los hitos y tareas de una meta, aparecerá aquí como parte de tu historial."
              action={
                <button type="button" className="btn btn-soft" onClick={() => setFilter('active')}>
                  Ver metas en curso
                </button>
              }
            />
          )}
        </div>
      ) : (
        <div className="goals-grid">
          {visible.map(({ goal, breakdown, deadline }) => {
            const preview = breakdown.units.slice(0, 3);
            const extra = breakdown.units.length - preview.length;
            const next = breakdown.nextUnit;
            const done = goal.status === 'done';
            return (
              <article key={goal.id} className={`goal-card card color-${goal.color} ${done ? 'is-done' : ''}`}>
                <header className="goal-card-head">
                  <div className="goal-card-tags">
                    <span className="goal-area">
                      <span className="goal-area-dot" aria-hidden="true" />
                      {goal.category}
                    </span>
                    <span className="goal-horizon">
                      <Flag size={12} aria-hidden="true" /> {HORIZON_LABEL[goal.horizon]}
                    </span>
                  </div>
                  <div className="goal-card-tools">
                    <button
                      type="button"
                      className="icon-btn icon-btn-sm"
                      aria-label={`Editar meta ${goal.title}`}
                      title="Editar meta"
                      onClick={() => ui.openGoalForm(goal)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-sm icon-btn-danger"
                      aria-label={`Eliminar meta ${goal.title}`}
                      title="Eliminar meta"
                      onClick={() => removeGoal(goal)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </header>

                <div className="goal-card-main">
                  <div className="goal-card-copy">
                    <h2 className="goal-card-title">
                      <a href={`#/metas/${goal.id}`}>{goal.title}</a>
                    </h2>
                    {goal.description && <p className="goal-card-desc">{goal.description}</p>}
                    {deadline && (
                      <span className={`deadline-pill tone-${deadline.tone}`}>
                        <CalendarDays size={13} aria-hidden="true" /> {deadline.text}
                      </span>
                    )}
                  </div>
                  <ProgressRing value={breakdown.pct} size={82} stroke={7} tone={done ? 'green' : 'primary'} label={`${breakdown.pct}% completado`}>
                    <span className="goal-ring-value">{breakdown.pct}%</span>
                  </ProgressRing>
                </div>

                <div className="goal-progress-copy">
                  <span>
                    <strong>{breakdown.units.filter((u) => u.done).length}</strong> de {breakdown.units.length || 0}{' '}
                    {breakdown.units.length === 1 ? 'paso completado' : 'pasos completados'}
                  </span>
                  <span>
                    {breakdown.milestonesDone}/{breakdown.milestoneCount} hitos · {breakdown.tasksDone}/{breakdown.tasksCount} tareas
                  </span>
                </div>
                <div className="bar bar-thick" aria-hidden="true">
                  <span style={{ width: `${breakdown.pct}%` }} />
                </div>

                <div className="goal-steps-preview">
                  <p className="goal-steps-label">Hitos</p>
                  {preview.length > 0 ? (
                    <ul className="goal-steps-list">
                      {preview.map((unit) => (
                        <li key={unit.id} className={unit.done ? 'is-done' : ''}>
                          <span className="goal-step-mark" aria-hidden="true">
                            {unit.done ? <Check size={12} strokeWidth={3} /> : <Circle size={11} />}
                          </span>
                          <span className="goal-step-title">{unit.title}</span>
                          {unit.kind === 'milestone' && unit.tasks && unit.tasks.length > 0 && (
                            <span className="goal-step-count">
                              {unit.tasksDone}/{unit.tasks.length}
                            </span>
                          )}
                        </li>
                      ))}
                      {extra > 0 && <li className="goal-step-more">+ {extra} {extra === 1 ? 'hito más' : 'hitos más'}</li>}
                    </ul>
                  ) : (
                    <p className="goal-steps-empty">Añade hitos y tareas para convertir esta meta en pasos concretos.</p>
                  )}
                </div>

                {next && !done && (
                  <div className="goal-next-step">
                    <span className="goal-next-label">Siguiente paso</span>
                    <span className="goal-next-title">
                      <ListChecks size={14} aria-hidden="true" /> {next.title}
                    </span>
                  </div>
                )}

                <footer className="goal-card-foot">
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() =>
                      ui.openTaskForm({
                        defaults: {
                          goalId: goal.id,
                          milestoneId: next?.kind === 'milestone' ? next.id : null,
                          dueDate: today,
                        },
                      })
                    }
                  >
                    <Plus size={14} aria-hidden="true" /> Tarea para esta meta
                  </button>
                  <a className="text-link goal-open-link" href={`#/metas/${goal.id}`}>
                    {done ? 'Ver resumen' : 'Abrir meta'} <ArrowRight size={14} aria-hidden="true" />
                  </a>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
