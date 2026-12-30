import { useMemo, useState, type KeyboardEvent } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  ListChecks,
  Plus,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  addDays,
  addMonths,
  formatBadgeDate,
  formatLongDate,
  formatShortDate,
  monthGrid,
  monthTitle,
  weekDays,
  weekdayName,
  weekdayMini,
} from '../lib/date';
import { activeHabits } from '../lib/habits';
import { matchesRecurrence } from '../lib/recurrence';
import { agendaForDate, comparePendingTasks, timeValue } from '../lib/selectors';
import { useApp } from '../lib/store';
import { HORIZON_LABEL, type Task } from '../lib/types';
import TaskItem from '../components/TaskItem';

type CalendarMode = 'mes' | 'semana' | 'dia';

const MODES: { value: CalendarMode; label: string }[] = [
  { value: 'mes', label: 'Mes' },
  { value: 'semana', label: 'Semana' },
  { value: 'dia', label: 'Día' },
];

const WEEKDAY_HEADERS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

function sortDayTasks(a: Task, b: Task): number {
  const ad = a.status === 'done' ? 1 : 0;
  const bd = b.status === 'done' ? 1 : 0;
  if (ad !== bd) return ad - bd;
  const at = timeValue(a.dueTime);
  const bt = timeValue(b.dueTime);
  if (at !== bt) return at - bt;
  return comparePendingTasks(a, b);
}

export default function CalendarView() {
  const { state, today, actions, ui } = useApp();
  const [mode, setMode] = useState<CalendarMode>('mes');
  const [cursor, setCursor] = useState(today);
  const [selected, setSelected] = useState(today);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of state.tasks) {
      if (!task.dueDate) continue;
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    for (const list of map.values()) list.sort(sortDayTasks);
    return map;
  }, [state.tasks]);

  const goalsByDate = useMemo(() => {
    const map = new Map<string, typeof state.goals>();
    for (const goal of state.goals) {
      if (!goal.targetDate) continue;
      const list = map.get(goal.targetDate) ?? [];
      list.push(goal);
      map.set(goal.targetDate, list);
    }
    return map;
  }, [state.goals]);

  const habits = useMemo(() => activeHabits(state.habits), [state.habits]);

  const monthDays = useMemo(() => monthGrid(cursor), [cursor]);
  const weekDates = useMemo(() => weekDays(cursor), [cursor]);
  const selectedAgenda = useMemo(() => agendaForDate(state, selected), [state, selected]);

  const isCurrentMonth = (iso: string) => iso.slice(0, 7) === cursor.slice(0, 7);

  const periodTitle =
    mode === 'mes'
      ? monthTitle(cursor)
      : mode === 'semana'
        ? `${formatShortDate(weekDates[0], today)} – ${formatShortDate(weekDates[6], today)}`
        : formatLongDate(cursor, today);

  const goToday = () => {
    setCursor(today);
    setSelected(today);
  };

  const shift = (direction: -1 | 1) => {
    const next =
      mode === 'mes' ? addMonths(cursor, direction) : mode === 'semana' ? addDays(cursor, direction * 7) : addDays(cursor, direction);
    setCursor(next);
    setSelected(next);
  };

  const changeMode = (next: CalendarMode) => {
    if (next !== mode) setCursor(selected);
    setMode(next);
  };

  const selectDate = (iso: string) => {
    setSelected(iso);
    if (mode === 'dia') setCursor(iso);
  };

  const openDay = (iso: string) => {
    setSelected(iso);
    setCursor(iso);
    setMode('dia');
  };

  const addTaskFor = (iso: string) => {
    ui.openTaskForm({ defaults: { dueDate: iso } });
  };

  const handleCellKey = (event: KeyboardEvent<HTMLButtonElement>, iso: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectDate(iso);
    }
  };

  const renderMonth = () => (
    <div className="cal-month-wrap">
      <div className="cal-weekdays" role="row">
        {WEEKDAY_HEADERS.map((day, index) => (
          <div key={day} role="columnheader" className="cal-weekday" aria-label={day}>
            <span className="cal-weekday-long">{day}</span>
            <span className="cal-weekday-short" aria-hidden="true">
              {weekdayMini(weekDates[index])}
            </span>
          </div>
        ))}
      </div>
      <div className="cal-grid" role="grid" aria-label={`Calendario de ${monthTitle(cursor)}`}>
        {monthDays.map((iso) => {
          const dayTasks = tasksByDate.get(iso) ?? [];
          const scheduledHabits = habits.filter((h) => matchesRecurrence(h.recurrence, iso));
          const habitDone = scheduledHabits.filter((h) => h.completions[iso]).length;
          const goalsDue = goalsByDate.get(iso) ?? [];
          const outside = !isCurrentMonth(iso);
          const isToday = iso === today;
          const isSelected = iso === selected;
          const pending = dayTasks.filter((t) => t.status !== 'done').length;
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              className={`cal-cell ${outside ? 'is-outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
              aria-label={`${formatLongDate(iso, today)}: ${dayTasks.length} tareas, ${scheduledHabits.length} hábitos${
                goalsDue.length ? `, ${goalsDue.length} metas` : ''
              }`}
              aria-pressed={isSelected}
              onClick={() => selectDate(iso)}
              onDoubleClick={() => openDay(iso)}
              onKeyDown={(event) => handleCellKey(event, iso)}
              title={`${formatLongDate(iso, today)} · doble clic para ver el día`}
            >
              <span className="cal-cell-head">
                <span className="cal-daynum">{Number(iso.slice(8, 10))}</span>
                <span className="cal-cell-signals">
                  {scheduledHabits.length > 0 && (
                    <span
                      className={`cal-habit-signal ${habitDone === scheduledHabits.length ? 'is-complete' : ''}`}
                      title={`${habitDone} de ${scheduledHabits.length} hábitos`}
                      aria-hidden="true"
                    >
                      <Sparkles size={11} />
                      {habitDone}/{scheduledHabits.length}
                    </span>
                  )}
                  {goalsDue.length > 0 && (
                    <span className="cal-goal-signal" title="Fecha objetivo de una meta" aria-hidden="true">
                      <Flag size={11} />
                    </span>
                  )}
                </span>
              </span>
              <span className="cal-cell-body">
                {dayTasks.slice(0, 3).map((task) => (
                  <span
                    key={task.id}
                    className={`cal-task-chip prio-${task.priority} ${task.status === 'done' ? 'is-done' : ''}`}
                    title={`${task.title}${task.dueTime ? ` · ${task.dueTime}` : ''}`}
                  >
                    <span className="cal-task-dot" aria-hidden="true" />
                    <span className="cal-task-name">{task.dueTime ? `${task.dueTime} ` : ''}{task.title}</span>
                  </span>
                ))}
                {dayTasks.length > 3 && (
                  <span className="cal-more">
                    +{dayTasks.length - 3} {dayTasks.length - 3 === 1 ? 'tarea más' : 'tareas más'}
                  </span>
                )}
              </span>
              {dayTasks.length > 0 && (
                <span className="cal-mobile-dots" aria-hidden="true">
                  {dayTasks.slice(0, 4).map((task) => (
                    <i key={task.id} className={`prio-${task.priority} ${task.status === 'done' ? 'is-done' : ''}`} />
                  ))}
                </span>
              )}
              {pending > 0 && <span className="sr-only">{pending} pendientes</span>}
            </button>
          );
        })}
      </div>
      <p className="cal-month-hint">Selecciona un día para ver su agenda. Haz doble clic para abrirlo en vista de día.</p>
    </div>
  );

  const renderWeek = () => (
    <div className="week-scroll">
      <div className="week-grid" role="grid" aria-label={`Semana del ${formatLongDate(weekDates[0], today)}`}>
        {weekDates.map((iso) => {
          const dayTasks = tasksByDate.get(iso) ?? [];
          const scheduledHabits = habits.filter((h) => matchesRecurrence(h.recurrence, iso));
          const goalsDue = goalsByDate.get(iso) ?? [];
          const isToday = iso === today;
          const isSelected = iso === selected;
          return (
            <div
              key={iso}
              role="gridcell"
              tabIndex={0}
              className={`week-col ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
              onClick={() => selectDate(iso)}
              onDoubleClick={() => openDay(iso)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  selectDate(iso);
                }
              }}
              aria-label={`${formatLongDate(iso, today)}: ${dayTasks.length} tareas`}
              aria-pressed={isSelected}
            >
              <header className="week-col-head">
                <span className="week-col-day">{weekdayName(iso, 'short')}</span>
                <span className="week-col-num">{Number(iso.slice(8, 10))}</span>
                <span className="week-col-month">{formatShortDate(iso, today).split(' ')[1]}</span>
              </header>
              <div className="week-col-body">
                {goalsDue.map((goal) => (
                  <a key={goal.id} href={`#/metas/${goal.id}`} className="week-goal-chip" onClick={(event) => event.stopPropagation()}>
                    <Flag size={11} aria-hidden="true" /> {goal.title}
                  </a>
                ))}
                {dayTasks.length === 0 && scheduledHabits.length === 0 && goalsDue.length === 0 && (
                  <span className="week-empty">Sin planes</span>
                )}
                {dayTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    className={`week-task prio-${task.priority} ${task.status === 'done' ? 'is-done' : ''}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      ui.openTaskForm({ task });
                    }}
                    title="Editar tarea"
                  >
                    {task.dueTime && <span className="week-task-time">{task.dueTime}</span>}
                    <span className="week-task-title">{task.title}</span>
                  </button>
                ))}
                {scheduledHabits.length > 0 && (
                  <div className="week-habits">
                    {scheduledHabits.map((habit) => {
                      const done = Boolean(habit.completions[iso]);
                      const canToggle = iso <= today;
                      return (
                        <button
                          key={habit.id}
                          type="button"
                          className={`week-habit ${done ? 'is-done' : ''}`}
                          disabled={!canToggle}
                          title={canToggle ? (done ? 'Desmarcar hábito' : 'Marcar hábito') : 'Aún no se puede marcar'}
                          onClick={(event) => {
                            event.stopPropagation();
                            actions.toggleHabitDate(habit.id, iso);
                          }}
                        >
                          <span className="week-habit-check" aria-hidden="true">
                            {done && <Check size={10} strokeWidth={3.2} />}
                          </span>
                          <span>{habit.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="week-add"
                onClick={(event) => {
                  event.stopPropagation();
                  addTaskFor(iso);
                }}
                aria-label={`Añadir tarea el ${formatLongDate(iso, today)}`}
              >
                <Plus size={13} aria-hidden="true" /> Añadir
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderDay = () => {
    const { tasks, habits: dayHabits, goalDeadlines } = selectedAgenda;
    const doneCount = tasks.filter((t) => t.status === 'done').length;
    const habitsDone = dayHabits.filter((h) => h.completions[selected]).length;
    const canToggleHabits = selected <= today;
    return (
      <section className="panel day-panel" aria-labelledby="day-panel-title">
        <header className="day-panel-head">
          <div>
            <p className="eyebrow">{selected === today ? 'Hoy' : formatBadgeDate(selected, today)}</p>
            <h2 id="day-panel-title" className="day-panel-title">
              {formatLongDate(selected, today)}
            </h2>
            <p className="day-panel-sub">
              {tasks.length} {tasks.length === 1 ? 'tarea' : 'tareas'} · {dayHabits.length} hábitos · {goalDeadlines.length}{' '}
              {goalDeadlines.length === 1 ? 'meta con fecha límite' : 'metas con fecha límite'}
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => addTaskFor(selected)}>
            <Plus size={16} aria-hidden="true" /> Añadir tarea
          </button>
        </header>

        <div className="day-panel-grid">
          <div className="day-panel-main">
            <div className="day-section-head">
              <h3 className="day-section-title">
                <ListChecks size={16} aria-hidden="true" /> Tareas del día <span>{tasks.length}</span>
              </h3>
              {tasks.length > 0 && (
                <span className="day-section-meta">
                  {doneCount} de {tasks.length} hechas
                </span>
              )}
            </div>
            {tasks.length === 0 ? (
              <div className="day-empty">
                <p>No hay tareas para este día.</p>
                <button type="button" className="btn btn-soft btn-sm" onClick={() => addTaskFor(selected)}>
                  <Plus size={14} aria-hidden="true" /> Planificar una tarea
                </button>
              </div>
            ) : (
              <ul className="task-list day-task-list">
                {tasks.map((task) => (
                  <TaskItem key={task.id} task={task} showDate={false} dense />
                ))}
              </ul>
            )}
          </div>

          <aside className="day-panel-side">
            <div className="day-side-block">
              <h3 className="day-section-title">
                <Sparkles size={16} aria-hidden="true" /> Hábitos <span>{dayHabits.length}</span>
              </h3>
              {dayHabits.length === 0 ? (
                <p className="day-side-empty">Ningún hábito programado para este día.</p>
              ) : (
                <>
                  <p className="day-side-meta">
                    {habitsDone} de {dayHabits.length} completados
                    {!canToggleHabits && ' · podrás marcarlos cuando llegue el día'}
                  </p>
                  <ul className="agenda-habit-list">
                    {dayHabits.map((habit) => {
                      const done = Boolean(habit.completions[selected]);
                      return (
                        <li key={habit.id}>
                          <button
                            type="button"
                            className={`agenda-habit-row color-${habit.color} ${done ? 'is-done' : ''}`}
                            disabled={!canToggleHabits}
                            aria-pressed={done}
                            onClick={() => actions.toggleHabitDate(habit.id, selected)}
                          >
                            <span className="agenda-habit-check" aria-hidden="true">
                              {done && <Check size={12} strokeWidth={3.2} />}
                            </span>
                            <span>{habit.name}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>

            <div className="day-side-block">
              <h3 className="day-section-title">
                <Target size={16} aria-hidden="true" /> Metas con fecha límite <span>{goalDeadlines.length}</span>
              </h3>
              {goalDeadlines.length === 0 ? (
                <p className="day-side-empty">Sin fechas objetivo para este día.</p>
              ) : (
                <ul className="agenda-goal-list">
                  {goalDeadlines.map((goal) => (
                    <li key={goal.id}>
                      <a href={`#/metas/${goal.id}`} className={`agenda-goal-row color-${goal.color}`}>
                        <span className="agenda-goal-icon" aria-hidden="true">
                          <Flag size={14} />
                        </span>
                        <span className="agenda-goal-copy">
                          <strong>{goal.title}</strong>
                          <small>
                            {goal.status === 'done' ? 'Completada' : HORIZON_LABEL[goal.horizon]} · {goal.category}
                          </small>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </section>
    );
  };

  const renderSideAgenda = () => {
    const { tasks, habits: dayHabits, goalDeadlines } = selectedAgenda;
    const canToggleHabits = selected <= today;
    const doneCount = tasks.filter((t) => t.status === 'done').length;
    return (
      <aside className="panel calendar-agenda" aria-labelledby="agenda-title">
        <header className="calendar-agenda-head">
          <div>
            <span className={`agenda-date-pill ${selected === today ? 'is-today' : ''}`}>
              {selected === today ? 'Hoy' : formatBadgeDate(selected, today)}
            </span>
            <h2 id="agenda-title" className="calendar-agenda-title">
              {formatLongDate(selected, today)}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => addTaskFor(selected)}
            aria-label={`Añadir tarea el ${formatLongDate(selected, today)}`}
          >
            <Plus size={15} aria-hidden="true" /> Tarea
          </button>
        </header>

        <div className="agenda-section">
          <div className="agenda-section-head">
            <h3>
              <ListChecks size={15} aria-hidden="true" /> Tareas
            </h3>
            <span>{tasks.length > 0 ? `${doneCount}/${tasks.length} hechas` : '0'}</span>
          </div>
          {tasks.length === 0 ? (
            <p className="agenda-empty">Día libre de tareas. Puedes añadir una o dejar espacio.</p>
          ) : (
            <ul className="task-list agenda-task-list">
              {tasks.map((task) => (
                <TaskItem key={task.id} task={task} dense showDate={false} />
              ))}
            </ul>
          )}
        </div>

        <div className="agenda-section">
          <div className="agenda-section-head">
            <h3>
              <Sparkles size={15} aria-hidden="true" /> Hábitos
            </h3>
            <span>
              {dayHabits.length > 0 ? `${dayHabits.filter((h) => h.completions[selected]).length}/${dayHabits.length}` : '0'}
            </span>
          </div>
          {dayHabits.length === 0 ? (
            <p className="agenda-empty">Ningún hábito programado para este día.</p>
          ) : (
            <ul className="agenda-habit-list">
              {dayHabits.map((habit) => {
                const done = Boolean(habit.completions[selected]);
                return (
                  <li key={habit.id}>
                    <button
                      type="button"
                      className={`agenda-habit-row color-${habit.color} ${done ? 'is-done' : ''}`}
                      disabled={!canToggleHabits}
                      aria-pressed={done}
                      title={canToggleHabits ? undefined : 'Podrás marcarlo cuando llegue el día'}
                      onClick={() => actions.toggleHabitDate(habit.id, selected)}
                    >
                      <span className="agenda-habit-check" aria-hidden="true">
                        {done && <Check size={12} strokeWidth={3.2} />}
                      </span>
                      <span>{habit.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {goalDeadlines.length > 0 && (
          <div className="agenda-section">
            <div className="agenda-section-head">
              <h3>
                <Flag size={15} aria-hidden="true" /> Metas
              </h3>
              <span>{goalDeadlines.length}</span>
            </div>
            <ul className="agenda-goal-list">
              {goalDeadlines.map((goal) => (
                <li key={goal.id}>
                  <a href={`#/metas/${goal.id}`} className={`agenda-goal-row color-${goal.color}`}>
                    <span className="agenda-goal-icon" aria-hidden="true">
                      <Flag size={14} />
                    </span>
                    <span className="agenda-goal-copy">
                      <strong>{goal.title}</strong>
                      <small>Fecha objetivo · {goal.category}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <footer className="calendar-agenda-foot">
          <button type="button" className="text-link text-link-btn" onClick={() => openDay(selected)}>
            <Clock size={14} aria-hidden="true" /> Abrir el día completo
          </button>
        </footer>
      </aside>
    );
  };

  return (
    <div className="view calendar-view">
      <header className="view-head calendar-view-head">
        <div className="view-head-copy">
          <p className="eyebrow">Tu tiempo, con perspectiva</p>
          <h1 className="view-title">Calendario</h1>
          <p className="view-sub">Fechas límite, tareas, hábitos y metas en un mismo mapa. Elige el ritmo que necesitas: mes, semana o día.</p>
        </div>
        <div className="view-actions calendar-head-actions">
          <div className="view-switch" role="group" aria-label="Vista del calendario">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                className={`view-switch-btn ${mode === m.value ? 'is-active' : ''}`}
                aria-pressed={mode === m.value}
                onClick={() => changeMode(m.value)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-sm calendar-today-btn" onClick={goToday}>
            Hoy
          </button>
        </div>
      </header>

      <div className="calendar-nav card">
        <button type="button" className="icon-btn calendar-arrow" onClick={() => shift(-1)} aria-label={mode === 'mes' ? 'Mes anterior' : mode === 'semana' ? 'Semana anterior' : 'Día anterior'}>
          <ChevronLeft size={19} />
        </button>
        <div className="calendar-nav-title">
          <CalendarDays size={17} aria-hidden="true" />
          <h2>{periodTitle}</h2>
          {mode !== 'dia' && (
            <span className="calendar-nav-sub">
              {mode === 'mes'
                ? 'Tareas, hábitos y metas'
                : `${formatLongDate(weekDates[0], today)} – ${formatLongDate(weekDates[6], today)}`}
            </span>
          )}
        </div>
        <button type="button" className="icon-btn calendar-arrow" onClick={() => shift(1)} aria-label={mode === 'mes' ? 'Mes siguiente' : mode === 'semana' ? 'Semana siguiente' : 'Día siguiente'}>
          <ChevronRight size={19} />
        </button>
      </div>

      {mode === 'dia' ? (
        renderDay()
      ) : (
        <div className="calendar-layout">
          <section className="panel calendar-main" aria-label={mode === 'mes' ? 'Vista mensual' : 'Vista semanal'}>
            {mode === 'mes' ? renderMonth() : renderWeek()}
          </section>
          {renderSideAgenda()}
        </div>
      )}

      {mode === 'dia' && (
        <div className="calendar-day-links">
          <button
            type="button"
            className="text-link text-link-btn"
            onClick={() => {
              setCursor(selected);
              setMode('mes');
            }}
          >
            Ver este día en el mes
          </button>
          <span className="calendar-day-priority-legend" aria-hidden="true">
            <i className="prio-alta" /> Alta <i className="prio-media" /> Media <i className="prio-baja" /> Baja
          </span>
        </div>
      )}
    </div>
  );
}
