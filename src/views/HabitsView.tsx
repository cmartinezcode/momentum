import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Flame,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  addDays,
  formatBadgeDate,
  formatLongDate,
  formatShortDate,
  weekdayName,
} from '../lib/date';
import {
  habitHeatmap,
  habitStats,
  habitWeek,
  habitWeeklySeries,
  todayHabitProgress,
} from '../lib/habits';
import { describeRecurrence, nextOccurrence } from '../lib/recurrence';
import { useApp } from '../lib/store';
import { PRIORITY_LABEL, type Habit, type TaskSeries } from '../lib/types';
import EmptyState from '../components/EmptyState';
import ViewHeader from '../components/ViewHeader';

type Tab = 'habitos' | 'recurrentes';

const COLOR_LABELS: Record<string, string> = {
  green: 'Verde',
  violet: 'Violeta',
  amber: 'Ámbar',
  blue: 'Azul',
  rose: 'Rosa',
};

const HEAT_LABEL: Record<string, string> = {
  done: 'completado',
  missed: 'no completado',
  pending: 'pendiente',
  future: 'programado',
  off: 'no programado',
};

function nextDatesForSeries(series: TaskSeries, today: string, count = 3): string[] {
  const out: string[] = [];
  let cursor = today;
  for (let i = 0; i < 16 && out.length < count; i++) {
    const next = nextOccurrence(series.recurrence, cursor);
    if (!next) break;
    out.push(next);
    cursor = addDays(next, 1);
  }
  return out;
}

export default function HabitsView() {
  const { state, today, actions, ui } = useApp();
  const [tab, setTab] = useState<Tab>('habitos');

  const habitCards = useMemo(
    () =>
      state.habits
        .filter((h) => !h.archived)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((habit) => ({
          habit,
          stats: habitStats(habit, today, 28),
          week: habitWeek(habit, today),
          heat: habitHeatmap(habit, today, 12),
          weekly: habitWeeklySeries(habit, today, 8),
        })),
    [state.habits, today],
  );

  const seriesCards = useMemo(
    () =>
      state.series.map((series) => {
        const instances = state.tasks.filter((t) => t.seriesId === series.id);
        return {
          series,
          nextDates: nextDatesForSeries(series, today, 3),
          completed: instances.filter((t) => t.status === 'done').length,
          pending: instances.filter((t) => t.status !== 'done').length,
          lastCompleted: instances
            .filter((t) => t.status === 'done' && t.completedAt)
            .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))[0]?.completedAt,
        };
      }),
    [state.series, state.tasks, today],
  );

  const todayProgress = todayHabitProgress(state, today);
  const totalScheduled = habitCards.reduce((acc, c) => acc + c.stats.scheduled, 0);
  const totalDone = habitCards.reduce((acc, c) => acc + c.stats.done, 0);
  const consistency = totalScheduled ? Math.round((totalDone / totalScheduled) * 100) : 0;
  const bestCurrentStreak = habitCards.reduce((acc, c) => Math.max(acc, c.stats.streak), 0);
  const activeSeries = seriesCards.filter((c) => c.series.active).length;

  const removeHabit = (habit: Habit) => {
    ui.confirm({
      title: 'Eliminar hábito',
      message: `Se borrará «${habit.name}» y todo su historial de cumplimiento. Esta acción no se puede deshacer desde fuera de la app.`,
      confirmLabel: 'Eliminar hábito',
      tone: 'danger',
      onConfirm: () => {
        const snapshot = state;
        actions.deleteHabit(habit.id);
        ui.toast('Hábito eliminado', {
          action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
        });
      },
    });
  };

  const removeSeries = (series: TaskSeries) => {
    ui.confirm({
      title: 'Eliminar tarea recurrente',
      message: `Se eliminarán las repeticiones pendientes de «${series.title}». Las tareas ya completadas se conservarán en tu historial.`,
      confirmLabel: 'Eliminar recurrente',
      tone: 'danger',
      onConfirm: () => {
        const snapshot = state;
        actions.deleteSeries(series.id);
        ui.toast('Tarea recurrente eliminada', {
          action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
        });
      },
    });
  };

  const toggleSeries = (series: TaskSeries) => {
    actions.toggleSeriesActive(series.id);
    ui.toast(
      series.active
        ? `«${series.title}» en pausa. No se generarán nuevas fechas.`
        : `«${series.title}» reactivada. Ya tienes sus próximas fechas.`,
      { tone: 'success' },
    );
  };

  const markToday = (habit: Habit, date: string) => {
    actions.toggleHabitDate(habit.id, date);
  };

  const renderHabit = (card: (typeof habitCards)[number]) => {
    const { habit, stats, week, heat, weekly } = card;
    const scheduledToday = stats.todayScheduled;
    const isTodayDone = stats.todayDone;
    return (
      <article key={habit.id} className={`habit-card card color-${habit.color}`}>
        <header className="habit-card-head">
          <div className="habit-card-title-wrap">
            <span className="habit-symbol" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <div className="habit-card-title-copy">
              <h3 className="habit-card-title">{habit.name}</h3>
              <p className="habit-card-schedule">
                {describeRecurrence(habit.recurrence, 'long')}
                <span className="habit-color-label"> · {COLOR_LABELS[habit.color]}</span>
              </p>
            </div>
          </div>
          <div className="habit-card-tools">
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              aria-label={`Editar hábito ${habit.name}`}
              title="Editar hábito"
              onClick={() => ui.openHabitForm(habit)}
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-sm icon-btn-danger"
              aria-label={`Eliminar hábito ${habit.name}`}
              title="Eliminar hábito"
              onClick={() => removeHabit(habit)}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </header>

        {habit.note && <p className="habit-note">{habit.note}</p>}

        <div className="habit-today-row">
          <div className="habit-streak-block">
            <span className="habit-flame" aria-hidden="true">
              <Flame size={17} />
            </span>
            <div>
              <p className="habit-streak-value">
                {stats.streak} {stats.streak === 1 ? 'día' : 'días'} de racha
              </p>
              <p className="habit-streak-sub">Mejor racha: {stats.best} {stats.best === 1 ? 'día' : 'días'}</p>
            </div>
          </div>
          {scheduledToday ? (
            <button
              type="button"
              className={`btn btn-sm habit-today-btn ${isTodayDone ? 'is-done' : ''}`}
              onClick={() => markToday(habit, today)}
              aria-pressed={isTodayDone}
            >
              <span className="habit-today-check" aria-hidden="true">
                {isTodayDone && <Check size={13} strokeWidth={3.2} />}
              </span>
              {isTodayDone ? 'Hecho hoy' : 'Marcar hoy'}
            </button>
          ) : (
            <span className="pill pill-quiet">Hoy no toca</span>
          )}
        </div>

        <div className="habit-week-block">
          <div className="habit-week-head">
            <span>Esta semana</span>
            <span className="habit-week-count">
              {week.filter((c) => c.scheduled && c.done).length} de {week.filter((c) => c.scheduled).length} hechos
            </span>
          </div>
          <div className="habit-week-grid">
            {week.map((cell) => {
              const canToggle = cell.scheduled && !cell.isFuture;
              return (
                <div key={cell.date} className="habit-week-col">
                  <span className="habit-week-day">{weekdayName(cell.date, 'short').charAt(0).toUpperCase()}</span>
                  <button
                    type="button"
                    className={`habit-week-cell ${cell.done ? 'is-done' : ''} ${cell.scheduled ? 'is-scheduled' : 'is-off'} ${
                      cell.isToday ? 'is-today' : ''
                    } ${cell.scheduled && !cell.done && !cell.isFuture && !cell.isToday ? 'is-missed' : ''}`}
                    disabled={!canToggle}
                    aria-label={`${habit.name}, ${weekdayName(cell.date, 'long')} ${Number(cell.date.slice(8, 10))}: ${
                      cell.done ? 'completado' : cell.scheduled ? 'pendiente' : 'no programado'
                    }`}
                    aria-pressed={cell.done}
                    title={
                      cell.scheduled
                        ? `${formatShortDate(cell.date, today)} · ${
                            cell.done ? 'completado (pulsa para desmarcar)' : canToggle ? 'pulsa para marcar' : 'pendiente'
                          }`
                        : 'No programado'
                    }
                    onClick={() => actions.toggleHabitDate(habit.id, cell.date)}
                  >
                    {cell.done ? <Check size={13} strokeWidth={3.2} aria-hidden="true" /> : <span aria-hidden="true" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="habit-history-block">
          <div className="habit-history-head">
            <span>Últimas 12 semanas</span>
            <span className="habit-consistency-badge">
              <TrendingUp size={13} aria-hidden="true" /> {stats.pct}% de constancia
            </span>
          </div>
          <div className="habit-heat-wrap">
            <div className="habit-heat-weekdays" aria-hidden="true">
              {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => (
                <span key={d} className={i % 2 === 1 ? 'is-dim' : ''}>
                  {d}
                </span>
              ))}
            </div>
            <div className="habit-heatmap" role="img" aria-label={`Historial de constancia de ${habit.name} en las últimas 12 semanas`}>
              {heat.map((column) => (
                <div key={column[0].date} className="habit-heat-col">
                  {column.map((cell) => {
                    const canToggle = cell.status === 'done' || cell.status === 'missed' || cell.status === 'pending';
                    return (
                      <button
                        key={cell.date}
                        type="button"
                        className={`heat-cell is-${cell.status}`}
                        disabled={!canToggle}
                        title={`${formatShortDate(cell.date, today)} · ${HEAT_LABEL[cell.status]}`}
                        aria-label={`${formatShortDate(cell.date, today)}: ${HEAT_LABEL[cell.status]}`}
                        onClick={() => actions.toggleHabitDate(habit.id, cell.date)}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="habit-week-bars" aria-hidden="true">
            {weekly.map((count, index) => {
              const max = Math.max(1, ...weekly);
              return (
                <span key={index} className="habit-week-bar-col" title={`Semana ${index + 1}: ${count}`}>
                  <span className="habit-week-bar" style={{ height: `${Math.max(8, (count / max) * 100)}%` }} />
                </span>
              );
            })}
          </div>
          <div className="habit-history-foot">
            <span>
              <strong>{stats.done}</strong> de {stats.scheduled} veces en 28 días
            </span>
            <span className="heat-legend" aria-hidden="true">
              <i className="heat-dot is-done" /> Hecho
              <i className="heat-dot is-missed" /> Fallado
              <i className="heat-dot is-pending" /> Hoy
            </span>
          </div>
        </div>
      </article>
    );
  };

  const renderSeries = (card: (typeof seriesCards)[number]) => {
    const { series, nextDates, completed, pending } = card;
    const goal = series.goalId ? state.goals.find((g) => g.id === series.goalId) : undefined;
    return (
      <article key={series.id} className={`series-card card ${series.active ? '' : 'is-paused'}`}>
        <header className="series-card-head">
          <div className="series-title-wrap">
            <span className={`series-symbol ${series.active ? '' : 'is-paused'}`} aria-hidden="true">
              <Repeat size={17} />
            </span>
            <div>
              <h3 className="series-card-title">{series.title}</h3>
              <p className="series-card-sub">
                {series.category || 'Sin categoría'} · {describeRecurrence(series.recurrence, 'long')}
              </p>
            </div>
          </div>
          <span className={`status-badge ${series.active ? 'is-active' : 'is-paused'}`}>
            <span className="status-dot" aria-hidden="true" />
            {series.active ? 'Activa' : 'En pausa'}
          </span>
        </header>

        {series.notes && <p className="series-notes">{series.notes}</p>}

        <div className="series-meta-row">
          <span className={`pill pill-${series.priority}`}>{PRIORITY_LABEL[series.priority]} prioridad</span>
          <span className="series-time">
            <Clock size={13} aria-hidden="true" /> {series.dueTime || 'Todo el día'}
          </span>
          {goal && (
            <a className="task-goal" href={`#/metas/${goal.id}`} title={`Ver meta: ${goal.title}`}>
              <Target size={12} aria-hidden="true" />
              <span>{goal.title}</span>
            </a>
          )}
        </div>

        <div className="series-next">
          <p className="series-label">
            <CalendarDays size={14} aria-hidden="true" /> Próximas fechas
          </p>
          {series.active ? (
            <div className="series-date-list">
              {nextDates.map((date, index) => (
                <span key={date} className={`series-date-chip ${date === today ? 'is-today' : ''}`}>
                  <span className="series-date-index">{index + 1}</span>
                  <span>
                    <strong>{formatBadgeDate(date, today)}</strong>
                    <small>{formatLongDate(date, today).split(',')[0]}</small>
                  </span>
                </span>
              ))}
              {nextDates.length === 0 && <span className="series-no-dates">Sin próximas fechas dentro del horizonte.</span>}
            </div>
          ) : (
            <p className="series-paused-copy">
              Reactívala para volver a generar sus próximas fechas. El historial se conserva.
            </p>
          )}
        </div>

        <div className="series-stats">
          <div>
            <span className="series-stat-value">{completed}</span>
            <span className="series-stat-label">completadas</span>
          </div>
          <div>
            <span className="series-stat-value">{pending}</span>
            <span className="series-stat-label">pendientes</span>
          </div>
          <div>
            <span className="series-stat-value">{series.subtasks.length}</span>
            <span className="series-stat-label">subtareas por vez</span>
          </div>
        </div>

        <footer className="series-card-foot">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => ui.openSeriesForm(series)}>
            <Pencil size={14} aria-hidden="true" /> Editar
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={() => toggleSeries(series)}>
            {series.active ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {series.active ? 'Pausar' : 'Reactivar'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm series-delete" onClick={() => removeSeries(series)}>
            <Trash2 size={14} aria-hidden="true" /> Eliminar
          </button>
          <a className="text-link text-link-sm series-calendar-link" href="#/calendario">
            Ver en calendario <ArrowRight size={13} aria-hidden="true" />
          </a>
        </footer>
      </article>
    );
  };

  return (
    <div className="view habits-view">
      <ViewHeader
        eyebrow="Rituales que suman"
        title="Hábitos y recurrentes"
        subtitle="Lo pequeño que repites cada día construye lo grande. Marca tu progreso y deja que las tareas recurrentes se planifiquen solas."
      >
        <button type="button" className="btn btn-soft" onClick={() => ui.openHabitForm()}>
          <Plus size={16} aria-hidden="true" /> Nuevo hábito
        </button>
        <button type="button" className="btn btn-primary" onClick={() => ui.openSeriesForm()}>
          <Plus size={16} aria-hidden="true" /> Nueva recurrente
        </button>
      </ViewHeader>

      <div className="tabs-row">
        <div className="tabs" role="tablist" aria-label="Hábitos y tareas recurrentes">
          <button
            type="button"
            role="tab"
            id="tab-habitos"
            aria-selected={tab === 'habitos'}
            aria-controls="panel-habitos"
            className={`tab ${tab === 'habitos' ? 'is-active' : ''}`}
            onClick={() => setTab('habitos')}
          >
            <Sparkles size={15} aria-hidden="true" /> Hábitos
            <span className="tab-count">{state.habits.filter((h) => !h.archived).length}</span>
          </button>
          <button
            type="button"
            role="tab"
            id="tab-recurrentes"
            aria-selected={tab === 'recurrentes'}
            aria-controls="panel-recurrentes"
            className={`tab ${tab === 'recurrentes' ? 'is-active' : ''}`}
            onClick={() => setTab('recurrentes')}
          >
            <Repeat size={15} aria-hidden="true" /> Tareas recurrentes
            <span className="tab-count">{state.series.length}</span>
          </button>
        </div>
        <p className="tabs-aside">
          {tab === 'habitos'
            ? `${todayProgress.done} de ${todayProgress.total} hábitos hechos hoy`
            : `${activeSeries} ${activeSeries === 1 ? 'serie activa' : 'series activas'}`}
        </p>
      </div>

      {tab === 'habitos' && (
        <div id="panel-habitos" role="tabpanel" aria-labelledby="tab-habitos" className="tab-panel">
          <div className="stat-strip card">
            <div className="stat-strip-item">
              <span className="stat-strip-label">Hoy</span>
              <span className="stat-strip-value">
                {todayProgress.done} <small>de {todayProgress.total}</small>
              </span>
              <span className="stat-strip-sub">hábitos programados</span>
            </div>
            <div className="stat-strip-divider" aria-hidden="true" />
            <div className="stat-strip-item">
              <span className="stat-strip-label">Constancia · 28 días</span>
              <span className="stat-strip-value">
                {consistency}
                <small>%</small>
              </span>
              <span className="stat-strip-sub">
                {totalDone} de {totalScheduled} marcas posibles
              </span>
            </div>
            <div className="stat-strip-divider" aria-hidden="true" />
            <div className="stat-strip-item">
              <span className="stat-strip-label">Mejor racha actual</span>
              <span className="stat-strip-value">
                {bestCurrentStreak} <small>{bestCurrentStreak === 1 ? 'día' : 'días'}</small>
              </span>
              <span className="stat-strip-sub">lo importante es no romper la cadena</span>
            </div>
          </div>

          {habitCards.length === 0 ? (
            <div className="panel panel-empty">
              <EmptyState
                tone="green"
                icon={Sparkles}
                title="Empieza con un hábito pequeño"
                description="Leer 10 minutos, beber agua o caminar. Elige algo tan fácil que no puedas decir que no."
                action={
                  <button type="button" className="btn btn-green" onClick={() => ui.openHabitForm()}>
                    <Plus size={16} aria-hidden="true" /> Crear mi primer hábito
                  </button>
                }
              />
            </div>
          ) : (
            <div className="habit-grid">{habitCards.map(renderHabit)}</div>
          )}
        </div>
      )}

      {tab === 'recurrentes' && (
        <div id="panel-recurrentes" role="tabpanel" aria-labelledby="tab-recurrentes" className="tab-panel">
          <div className="info-banner">
            <span className="info-banner-icon" aria-hidden="true">
              <Repeat size={17} />
            </span>
            <div>
              <strong>Se planifican por ti, sin duplicados.</strong>
              <p>
                Cada tarea recurrente genera sus propias instancias según su calendario. Si editas la serie, las fechas futuras se
                recalculan y las completadas se conservan en tu historial.
              </p>
            </div>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => ui.openSeriesForm()}>
              <Plus size={14} aria-hidden="true" /> Crear recurrente
            </button>
          </div>

          {seriesCards.length === 0 ? (
            <div className="panel panel-empty">
              <EmptyState
                icon={Repeat}
                title="¿Algo que se repite cada semana o cada mes?"
                description="Crea una tarea recurrente y aparecerá en tu día y en el calendario exactamente cuando toque."
                action={
                  <button type="button" className="btn btn-primary" onClick={() => ui.openSeriesForm()}>
                    <Plus size={16} aria-hidden="true" /> Nueva tarea recurrente
                  </button>
                }
              />
            </div>
          ) : (
            <div className="series-grid">{seriesCards.map(renderSeries)}</div>
          )}
        </div>
      )}
    </div>
  );
}
