import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  CalendarClock,
  Check,
  CirclePlay,
  ListChecks,
  MoreHorizontal,
  Pencil,
  Repeat,
  RotateCcw,
  Target,
  Trash2,
} from 'lucide-react';
import { addDays, formatBadgeDate, formatShortDate } from '../lib/date';
import { useApp } from '../lib/store';
import { PRIORITY_LABEL, type Task } from '../lib/types';

interface TaskItemProps {
  task: Task;
  showDate?: boolean;
  showGoal?: boolean;
  dense?: boolean;
  className?: string;
}

export default function TaskItem({ task, showDate = false, showGoal = true, dense = false, className = '' }: TaskItemProps) {
  const { state, today, actions, ui } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const done = task.status === 'done';
  const doing = task.status === 'doing';
  const overdue = !done && Boolean(task.dueDate) && task.dueDate! < today;
  const goal = task.goalId ? state.goals.find((g) => g.id === task.goalId) : undefined;
  const series = task.seriesId ? state.series.find((s) => s.id === task.seriesId) : undefined;
  const subtasksDone = task.subtasks.filter((s) => s.done).length;

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKey);
    const first = menuRef.current?.querySelector<HTMLButtonElement>('button');
    first?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const postpone = (date: string, label: string) => {
    const snapshot = state;
    actions.postponeTask(task.id, date);
    closeMenu();
    ui.toast(`Pospuesta a ${label} · ${formatShortDate(date, today)}`, {
      action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
    });
  };

  const remove = () => {
    const snapshot = state;
    actions.deleteTask(task.id);
    closeMenu();
    ui.toast('Tarea eliminada', {
      action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
    });
  };

  const repeatMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const buttons = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
    if (!buttons.length) return;
    event.preventDefault();
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = 0;
    if (event.key === 'ArrowDown') next = (idx + 1) % buttons.length;
    else if (event.key === 'ArrowUp') next = (idx - 1 + buttons.length) % buttons.length;
    else if (event.key === 'End') next = buttons.length - 1;
    buttons[next]?.focus();
  };

  return (
    <li className={`task-item ${done ? 'is-done' : ''} ${doing ? 'is-doing' : ''} ${overdue ? 'is-overdue' : ''} ${dense ? 'is-dense' : ''} ${className}`}>
      <button
        type="button"
        className={`task-check ${done ? 'is-checked' : ''}`}
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Marcar «${task.title}» como pendiente` : `Completar «${task.title}»`}
        onClick={() => actions.toggleTask(task.id)}
      >
        <Check size={15} strokeWidth={3.2} aria-hidden="true" />
      </button>

      <div className="task-main">
        <button
          type="button"
          className="task-title-btn"
          onClick={() => ui.openTaskForm({ task })}
          title="Editar tarea"
        >
          <span className="task-title">{task.title}</span>
        </button>
        <div className="task-meta">
          {task.category && <span className="task-category">{task.category}</span>}
          {showGoal && goal && (
            <button
              type="button"
              className="task-goal"
              onClick={() => ui.navigate(`metas/${goal.id}`)}
              title={`Ver meta: ${goal.title}`}
            >
              <Target size={12} aria-hidden="true" />
              <span>{goal.title}</span>
            </button>
          )}
          {task.subtasks.length > 0 && (
            <span className="task-subtasks" title={`${subtasksDone} de ${task.subtasks.length} subtareas`}>
              <ListChecks size={13} aria-hidden="true" />
              {subtasksDone}/{task.subtasks.length}
            </span>
          )}
          {task.seriesId && (
            <span className="task-series-icon" title="Tarea recurrente">
              <Repeat size={12} aria-hidden="true" />
            </span>
          )}
          {overdue && (
            <span className="task-overdue">
              Atrasada · {formatShortDate(task.dueDate!, today)}
            </span>
          )}
          {doing && <span className="task-doing-tag">En curso</span>}
        </div>
      </div>

      <div className="task-side">
        {showDate && task.dueDate && (
          <span className={`task-date-badge ${overdue ? 'is-overdue' : ''}`}>{formatBadgeDate(task.dueDate, today)}</span>
        )}
        <span className={`pill ${done ? 'pill-done' : `pill-${task.priority}`}`}>
          {done ? 'Hecha' : PRIORITY_LABEL[task.priority]}
        </span>
        {task.dueTime && <span className="task-time">{task.dueTime}</span>}
      </div>

      <div className="task-menu" ref={menuWrapRef}>
        <button
          ref={triggerRef}
          type="button"
          className={`icon-btn icon-btn-sm task-menu-trigger ${menuOpen ? 'is-active' : ''}`}
          aria-label={`Más acciones para «${task.title}»`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <MoreHorizontal size={18} />
        </button>
        {menuOpen && (
          <div className="menu-popover" role="menu" ref={menuRef} onKeyDown={repeatMenuKey}>
            <button
              type="button"
              role="menuitem"
              className="menu-item"
              onClick={() => {
                closeMenu();
                ui.openTaskForm({ task });
              }}
            >
              <Pencil size={15} aria-hidden="true" /> Editar
            </button>
            {!done && task.status === 'todo' && (
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  closeMenu();
                  actions.setTaskStatus(task.id, 'doing');
                }}
              >
                <CirclePlay size={15} aria-hidden="true" /> Pasar a en curso
              </button>
            )}
            {doing && (
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  closeMenu();
                  actions.setTaskStatus(task.id, 'todo');
                }}
              >
                <RotateCcw size={15} aria-hidden="true" /> Volver a pendiente
              </button>
            )}
            {!done && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  onClick={() => postpone(addDays(today, 1), 'mañana')}
                >
                  <CalendarClock size={15} aria-hidden="true" /> Posponer a mañana
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="menu-item"
                  onClick={() => postpone(addDays(today, 7), 'la próxima semana')}
                >
                  <CalendarClock size={15} aria-hidden="true" /> Posponer una semana
                </button>
              </>
            )}
            {series && (
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  closeMenu();
                  ui.openSeriesForm(series);
                }}
              >
                <Repeat size={15} aria-hidden="true" /> Editar serie
              </button>
            )}
            <div className="menu-separator" role="separator" />
            <button type="button" role="menuitem" className="menu-item menu-item-danger" onClick={remove}>
              <Trash2 size={15} aria-hidden="true" /> Eliminar
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
