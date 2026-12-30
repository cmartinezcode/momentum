import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ListChecks,
  Plus,
  Repeat,
  Sparkles,
  Target,
} from 'lucide-react';
import { formatBadgeDate, formatLongDate, greetingFor, weekdayName } from '../lib/date';
import { goalBreakdown } from '../lib/goals';
import { habitsScheduledOn, habitWeek } from '../lib/habits';
import { describeRecurrence } from '../lib/recurrence';
import {
  futureTasksCount,
  nextSeriesOccurrences,
  todayAgenda,
  upcomingTasks,
} from '../lib/selectors';
import { useApp } from '../lib/store';
import { HORIZON_LABEL } from '../lib/types';
import EmptyState from '../components/EmptyState';
import TaskItem from '../components/TaskItem';

export default function TodayView() {
  const { state, today, actions, ui } = useApp();
  const [quickTitle, setQuickTitle] = useState('');
  const [quickHighlight, setQuickHighlight] = useState(false);

  const agenda = todayAgenda(state, today);
  const scheduledHabits = habitsScheduledOn(state.habits, today);
  const habitsDone = scheduledHabits.filter((h) => h.completions[today]).length;
  const activeGoals = state.goals
    .filter((g) => g.status === 'active')
    .map((goal) => ({ goal, breakdown: goalBreakdown(goal, state.tasks) }));
  const upcoming = upcomingTasks(state, today, 4);
  const futureCount = futureTasksCount(state, today);
  const recurring = nextSeriesOccurrences(state, today, 3);
  const activeSeriesCount = state.series.filter((s) => s.active).length;

  const name = state.settings.name.trim();
  const greeting = greetingFor();
  const eyebrow = `${greeting}${name ? `, ${name}` : ''} · ${formatLongDate(today)}`;

  const progressMessage =
    agenda.totalCount === 0
      ? 'Sin tareas para hoy. Disfruta del espacio libre.'
      : agenda.doneCount === agenda.totalCount
        ? 'Todo hecho por hoy. Buen trabajo.'
        : agenda.doneCount === 0
          ? 'Empieza por la tarea más importante.'
          : 'Buen ritmo. Paso a paso.';

  const handleQuickAdd = (event: FormEvent) => {
    event.preventDefault();
    const clean = quickTitle.trim();
    if (!clean) return;
    actions.quickAddTask(clean, today);
    setQuickTitle('');
    setQuickHighlight(true);
    window.setTimeout(() => setQuickHighlight(false), 900);
  };

  return (
    <div className="view today-view">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="hero-eyebrow">{eyebrow}</p>
          <h1 id="hero-title" className="hero-title">
            Un día a tu <em>ritmo</em>.
          </h1>
          <p className="hero-sub">Menos pendientes en tu cabeza. Más objetivos cumplidos.</p>
        </div>
        <div className="hero-progress">
          <p className="hero-progress-label">Tu avance de hoy</p>
          {agenda.totalCount === 0 ? (
            <p className="hero-progress-value">
              <strong>Sin tareas</strong>
            </p>
          ) : (
            <p className="hero-progress-value">
              <strong>{agenda.doneCount}</strong> de {agenda.totalCount} tareas
            </p>
          )}
          <div className="bar hero-bar" aria-hidden="true">
            <span style={{ width: `${agenda.pct}%` }} />
          </div>
          <p className="hero-progress-foot">{progressMessage}</p>
        </div>
      </section>

      <div className="today-mid">
        <section className="panel panel-habits" aria-labelledby="habits-today-title">
          <header className="panel-head">
            <div className="panel-title-wrap">
              <span className="panel-icon icon-green" aria-hidden="true">
                <Sparkles size={18} />
              </span>
              <h2 id="habits-today-title" className="panel-title">
                Hábitos
              </h2>
            </div>
            <div className="panel-head-right">
              <span className="panel-caption">
                {habitsDone} de {scheduledHabits.length} hoy
              </span>
              <a className="panel-link" href="#/habitos">
                Ver todos
              </a>
            </div>
          </header>

          {scheduledHabits.length === 0 ? (
            state.habits.length === 0 ? (
              <EmptyState
                compact
                icon={Sparkles}
                title="Empieza con un hábito pequeño"
                description="Leer 10 minutos o caminar a diario. Lo pequeño se vuelve grande."
                action={
                  <button type="button" className="btn btn-green btn-sm" onClick={() => ui.openHabitForm()}>
                    <Plus size={15} aria-hidden="true" /> Nuevo hábito
                  </button>
                }
              />
            ) : (
              <div className="panel-quiet">
                <p>Hoy no toca ninguno de tus hábitos.</p>
                <a className="text-link" href="#/habitos">
                  Revisar mis hábitos <ArrowRight size={14} aria-hidden="true" />
                </a>
              </div>
            )
          ) : (
            <div className="habit-mini-list">
              <div className="habit-mini-head" aria-hidden="true">
                <span className="habit-mini-name" />
                <div className="habit-dots habit-dots-head">
                  {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
              </div>
              {scheduledHabits.map((habit) => {
                const week = habitWeek(habit, today);
                return (
                  <div key={habit.id} className={`habit-mini-row color-${habit.color}`}>
                    <span className="habit-mini-name" title={habit.note ?? habit.name}>
                      {habit.name}
                    </span>
                    <div className="habit-dots">
                      {week.map((cell) => {
                        const canToggle = cell.scheduled && !cell.isFuture;
                        return (
                          <button
                            key={cell.date}
                            type="button"
                            className={`habit-dot ${cell.done ? 'is-done' : ''} ${cell.scheduled ? 'is-scheduled' : 'is-off'} ${
                              cell.isToday ? 'is-today' : ''
                            } ${cell.scheduled && !cell.done && !cell.isFuture && !cell.isToday ? 'is-missed' : ''}`}
                            disabled={!canToggle}
                            aria-pressed={cell.done}
                            aria-label={`${habit.name}, ${weekdayName(cell.date, 'long')} ${Number(cell.date.slice(8, 10))}: ${
                              cell.done ? 'completado' : cell.scheduled ? 'pendiente' : 'no programado'
                            }`}
                            title={
                              cell.scheduled
                                ? `${weekdayName(cell.date, 'long')} · ${cell.done ? 'completado' : canToggle ? 'marcar' : 'programado'}`
                                : 'No programado'
                            }
                            onClick={() => actions.toggleHabitDate(habit.id, cell.date)}
                          >
                            {cell.done && <Check size={12} strokeWidth={3.2} aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel panel-goals" aria-labelledby="goals-today-title">
          <header className="panel-head">
            <div className="panel-title-wrap">
              <span className="panel-icon icon-violet" aria-hidden="true">
                <Target size={18} />
              </span>
              <h2 id="goals-today-title" className="panel-title">
                Metas
              </h2>
            </div>
            <div className="panel-head-right">
              <span className="panel-caption">{activeGoals.length === 1 ? '1 en curso' : `${activeGoals.length} en curso`}</span>
              <a className="panel-link" href="#/metas">
                Ver metas
              </a>
            </div>
          </header>

          {activeGoals.length === 0 ? (
            state.goals.length === 0 ? (
              <EmptyState
                compact
                icon={Target}
                title="¿Qué quieres conseguir?"
                description="Crea una meta y divídela en pasos pequeños."
                action={
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => ui.openGoalForm()}>
                    <Plus size={15} aria-hidden="true" /> Nueva meta
                  </button>
                }
              />
            ) : (
              <div className="panel-quiet">
                <p>No tienes metas activas ahora mismo.</p>
                <div className="panel-quiet-actions">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => ui.openGoalForm()}>
                    <Plus size={15} aria-hidden="true" /> Nueva meta
                  </button>
                  <a className="text-link" href="#/metas">
                    Ver completadas
                  </a>
                </div>
              </div>
            )
          ) : (
            <div className="goal-mini-list">
              {activeGoals.slice(0, 3).map(({ goal, breakdown }) => (
                <a key={goal.id} href={`#/metas/${goal.id}`} className={`goal-mini color-${goal.color}`}>
                  <div className="goal-mini-top">
                    <div className="goal-mini-copy">
                      <p className="goal-mini-title">{goal.title}</p>
                      <p className="goal-mini-cat">
                        <span className="goal-mini-dot" aria-hidden="true" />
                        {goal.category} · {HORIZON_LABEL[goal.horizon]}
                      </p>
                    </div>
                    <span className="goal-mini-pct">{breakdown.pct}%</span>
                  </div>
                  <div className="bar" aria-hidden="true">
                    <span style={{ width: `${breakdown.pct}%` }} />
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="today-main">
        <section className="panel panel-tasks" aria-labelledby="tasks-today-title">
          <header className="panel-head">
            <div className="panel-title-wrap">
              <span className="panel-icon icon-violet" aria-hidden="true">
                <ListChecks size={18} />
              </span>
              <h2 id="tasks-today-title" className="panel-title">
                Tareas de hoy
              </h2>
            </div>
            <div className="panel-head-right">
              <span className="panel-caption">
                {agenda.totalCount === 0
                  ? 'Sin tareas'
                  : `${agenda.doneCount} de ${agenda.totalCount} hechas`}
              </span>
            </div>
          </header>

          <form className={`quick-add ${quickHighlight ? 'is-flash' : ''}`} onSubmit={handleQuickAdd}>
            <Plus size={17} aria-hidden="true" />
            <input
              className="quick-add-input"
              placeholder="Añadir una tarea rápida para hoy…"
              value={quickTitle}
              onChange={(event) => setQuickTitle(event.target.value)}
              aria-label="Añadir una tarea rápida para hoy"
              maxLength={160}
            />
            {quickTitle.trim() && (
              <button type="submit" className="quick-add-submit">
                Añadir
              </button>
            )}
          </form>

          {agenda.all.length === 0 ? (
            <EmptyState
              compact
              tone="lavender"
              icon={ListChecks}
              title="Hoy está despejado"
              description="Añade una tarea arriba o disfruta del espacio libre."
            />
          ) : (
            <ul className="task-list">
              {agenda.all.map((task) => (
                <TaskItem key={task.id} task={task} />
              ))}
            </ul>
          )}

          {agenda.totalCount > 0 && agenda.doneCount === agenda.totalCount && (
            <div className="today-done-banner">
              <CheckCircle2 size={17} aria-hidden="true" />
              <span>Todo hecho por hoy. Disfruta del resto del día.</span>
            </div>
          )}

          <footer className="panel-foot">
            <a className="text-link" href="#/tareas">
              Ver todas las tareas <ArrowRight size={14} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="text-link text-link-btn"
              onClick={() => ui.openTaskForm({ defaults: { dueDate: today } })}
            >
              <Plus size={14} aria-hidden="true" /> Añadir con prioridad, hora o meta
            </button>
          </footer>
        </section>

        <div className="today-side">
          <section className="panel panel-side" aria-labelledby="upcoming-title">
            <header className="panel-head">
              <div className="panel-title-wrap">
                <span className="panel-icon icon-violet" aria-hidden="true">
                  <CalendarClock size={18} />
                </span>
                <h2 id="upcoming-title" className="panel-title panel-title-sm">
                  Próximas actividades
                </h2>
              </div>
              <span className="panel-caption">{futureCount} próximas</span>
            </header>

            {upcoming.length === 0 ? (
              <div className="panel-quiet panel-quiet-sm">
                <p>Nada programado después de hoy.</p>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => ui.openTaskForm({ defaults: { dueDate: today } })}
                >
                  <Plus size={14} aria-hidden="true" /> Planificar algo
                </button>
              </div>
            ) : (
              <ul className="side-list">
                {upcoming.map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      className="side-row"
                      onClick={() => ui.openTaskForm({ task })}
                      title="Ver o editar tarea"
                    >
                      <span className="side-row-copy">
                        <span className="side-row-title">{task.title}</span>
                        <span className="side-row-sub">
                          {[task.category || 'Tarea', task.dueTime || 'Todo el día'].join(' · ')}
                        </span>
                      </span>
                      <span className={`date-pill ${task.priority === 'alta' ? 'date-pill-strong' : ''}`}>
                        {formatBadgeDate(task.dueDate!, today)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel panel-side" aria-labelledby="recurring-title">
            <header className="panel-head">
              <div className="panel-title-wrap">
                <span className="panel-icon icon-violet" aria-hidden="true">
                  <Repeat size={17} />
                </span>
                <h2 id="recurring-title" className="panel-title panel-title-sm">
                  Recurrentes
                </h2>
              </div>
              <span className="panel-caption">
                {activeSeriesCount === 0 ? 'Sin activas' : `${activeSeriesCount} activas`}
              </span>
            </header>

            {recurring.length === 0 ? (
              <div className="panel-quiet panel-quiet-sm">
                <p>Sin tareas recurrentes activas.</p>
                <button type="button" className="btn btn-soft btn-sm" onClick={() => ui.openSeriesForm()}>
                  <Plus size={14} aria-hidden="true" /> Crear recurrente
                </button>
              </div>
            ) : (
              <>
                <ul className="side-list">
                  {recurring.slice(0, 2).map(({ series, date }) => (
                    <li key={series.id}>
                      <button
                        type="button"
                        className="side-row"
                        onClick={() => ui.openSeriesForm(series)}
                        title="Editar tarea recurrente"
                      >
                        <span className="side-row-copy">
                          <span className="side-row-title">{series.title}</span>
                          <span className="side-row-sub">{describeRecurrence(series.recurrence, 'long')}</span>
                        </span>
                        <span className="date-pill">{formatBadgeDate(date, today)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <footer className="panel-foot panel-foot-tight">
                  <a className="text-link" href="#/habitos">
                    Gestionar recurrentes <ArrowRight size={14} aria-hidden="true" />
                  </a>
                </footer>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
