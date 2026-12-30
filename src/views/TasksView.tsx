import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Columns3,
  GripVertical,
  List,
  Plus,
  Search,
  Target,
  X,
} from 'lucide-react';
import { addDays, formatBadgeDate } from '../lib/date';
import { comparePendingTasks, localDate } from '../lib/selectors';
import { useApp } from '../lib/store';
import {
  CATEGORIES,
  PRIORITY_LABEL,
  type Priority,
  type Task,
  type TaskStatus,
} from '../lib/types';
import EmptyState from '../components/EmptyState';
import TaskItem from '../components/TaskItem';
import ViewHeader from '../components/ViewHeader';

type TaskFilter = 'all' | 'today' | 'upcoming' | 'overdue' | 'inbox' | 'done';
type ViewMode = 'list' | 'kanban';

const FILTER_LABELS: { value: TaskFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'today', label: 'Hoy' },
  { value: 'upcoming', label: 'Próximas' },
  { value: 'overdue', label: 'Atrasadas' },
  { value: 'inbox', label: 'Sin fecha' },
  { value: 'done', label: 'Completadas' },
];

const KANBAN_COLUMNS: { status: TaskStatus; title: string; hint: string }[] = [
  { status: 'todo', title: 'Por hacer', hint: 'Lo que aún no has empezado' },
  { status: 'doing', title: 'En curso', hint: 'En lo que estás ahora' },
  { status: 'done', title: 'Hechas', hint: 'Lo que ya has sacado adelante' },
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function matchesFilter(task: Task, filter: TaskFilter, today: string): boolean {
  const done = task.status === 'done';
  switch (filter) {
    case 'all':
      return !done;
    case 'today':
      return !done && task.dueDate === today;
    case 'upcoming':
      return !done && Boolean(task.dueDate) && task.dueDate! > today;
    case 'overdue':
      return !done && Boolean(task.dueDate) && task.dueDate! < today;
    case 'inbox':
      return !done && !task.dueDate;
    case 'done':
      return done;
  }
}

export default function TasksView() {
  const { state, today, actions, ui } = useApp();
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [priority, setPriority] = useState<'all' | Priority>('all');
  const [category, setCategory] = useState('all');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);

  const goalMap = useMemo(() => new Map(state.goals.map((g) => [g.id, g])), [state.goals]);
  const categoryOptions = useMemo(() => {
    const set = new Set<string>(CATEGORIES);
    for (const t of state.tasks) if (t.category) set.add(t.category);
    return [...set].sort((a, b) => a.localeCompare(b, 'es'));
  }, [state.tasks]);

  const counts = useMemo(() => {
    const result: Record<TaskFilter, number> = { all: 0, today: 0, upcoming: 0, overdue: 0, inbox: 0, done: 0 };
    for (const f of FILTER_LABELS) {
      result[f.value] = state.tasks.filter((t) => matchesFilter(t, f.value, today)).length;
    }
    return result;
  }, [state.tasks, today]);

  const q = normalize(query.trim());

  const matchesFacets = (task: Task) => {
    if (priority !== 'all' && task.priority !== priority) return false;
    if (category !== 'all' && (task.category || '') !== category) return false;
    if (!q) return true;
    const goalTitle = task.goalId ? goalMap.get(task.goalId)?.title ?? '' : '';
    const haystack = normalize(
      [task.title, task.notes ?? '', task.category ?? '', task.tags.join(' '), PRIORITY_LABEL[task.priority], goalTitle].join(' '),
    );
    return haystack.includes(q);
  };

  const facetsActive = Boolean(q) || priority !== 'all' || category !== 'all';
  const anyFilterActive = facetsActive || filter !== 'all';

  const clearFilters = () => {
    setQuery('');
    setPriority('all');
    setCategory('all');
    setFilter('all');
  };

  const filteredList = useMemo(() => {
    const list = state.tasks.filter((t) => matchesFilter(t, filter, today) && matchesFacets(t));
    if (filter === 'done') {
      return [...list].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
    }
    return [...list].sort(comparePendingTasks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.tasks, filter, today, q, priority, category, goalMap]);

  const groups = useMemo(() => {
    if (filter === 'done') {
      return filteredList.length ? [{ key: 'done', label: 'Completadas', items: filteredList }] : [];
    }
    const buckets: Record<string, Task[]> = { overdue: [], today: [], tomorrow: [], upcoming: [], inbox: [] };
    const tomorrow = addDays(today, 1);
    for (const task of filteredList) {
      if (!task.dueDate) buckets.inbox.push(task);
      else if (task.dueDate < today) buckets.overdue.push(task);
      else if (task.dueDate === today) buckets.today.push(task);
      else if (task.dueDate === tomorrow) buckets.tomorrow.push(task);
      else buckets.upcoming.push(task);
    }
    const defs: { key: string; label: string; items: Task[] }[] = [
      { key: 'overdue', label: 'Atrasadas', items: buckets.overdue },
      { key: 'today', label: 'Hoy', items: buckets.today },
      { key: 'tomorrow', label: 'Mañana', items: buckets.tomorrow },
      { key: 'upcoming', label: 'Próximas', items: buckets.upcoming },
      { key: 'inbox', label: 'Sin fecha', items: buckets.inbox },
    ];
    return defs.filter((g) => g.items.length > 0);
  }, [filteredList, filter, today]);

  const kanban = useMemo(() => {
    const base = state.tasks.filter(matchesFacets);
    const doneScope = (task: Task) => {
      if (filter === 'done') return true;
      if (filter === 'all') {
        const day = localDate(task.completedAt);
        return day >= addDays(today, -6) && day <= today;
      }
      if (filter === 'today') return localDate(task.completedAt) === today;
      return false;
    };
    const pendingScope = (task: Task) => {
      if (task.status === 'done') return false;
      if (filter === 'done') return false;
      return matchesFilter(task, filter === 'all' ? 'all' : filter, today);
    };
    const pending = base.filter(pendingScope).sort(comparePendingTasks);
    const done = base.filter((t) => t.status === 'done' && doneScope(t)).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
    const hiddenDone = base.filter((t) => t.status === 'done' && !doneScope(t)).length;
    return {
      todo: pending.filter((t) => t.status === 'todo'),
      doing: pending.filter((t) => t.status === 'doing'),
      done,
      hiddenDone,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.tasks, filter, today, q, priority, category, goalMap]);

  const handleDrop = (status: TaskStatus) => {
    setDragOver(null);
    if (!dragId) return;
    const task = state.tasks.find((t) => t.id === dragId);
    if (task && task.status !== status) {
      actions.setTaskStatus(task.id, status);
    }
    setDragId(null);
  };

  const showEmpty = viewMode === 'list' ? filteredList.length === 0 : kanban.todo.length + kanban.doing.length + kanban.done.length === 0;

  return (
    <div className="view tasks-view">
      <ViewHeader
        eyebrow="Organiza lo que importa"
        title="Tareas"
        subtitle="Todo lo que tienes entre manos, en un solo lugar. Filtra, prioriza y avanza."
      >
        <div className="view-switch" role="group" aria-label="Tipo de vista">
          <button
            type="button"
            className={`view-switch-btn ${viewMode === 'list' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
          >
            <List size={16} aria-hidden="true" /> Lista
          </button>
          <button
            type="button"
            className={`view-switch-btn ${viewMode === 'kanban' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'kanban'}
            onClick={() => setViewMode('kanban')}
          >
            <Columns3 size={16} aria-hidden="true" /> Kanban
          </button>
        </div>
      </ViewHeader>

      <div className="toolbar">
        <div className="toolbar-top">
          <div className="search-field">
            <Search size={17} aria-hidden="true" />
            <input
              className="search-field-input"
              placeholder="Buscar por título, etiqueta, meta…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Buscar tareas"
            />
            {query && (
              <button type="button" className="search-clear" aria-label="Limpiar búsqueda" onClick={() => setQuery('')}>
                <X size={15} />
              </button>
            )}
          </div>
          <select
            className="select select-compact toolbar-select"
            value={priority}
            onChange={(event) => setPriority(event.target.value as 'all' | Priority)}
            aria-label="Filtrar por prioridad"
          >
            <option value="all">Toda prioridad</option>
            <option value="alta">Prioridad alta</option>
            <option value="media">Prioridad media</option>
            <option value="baja">Prioridad baja</option>
          </select>
          <select
            className="select select-compact toolbar-select"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filtrar por categoría"
          >
            <option value="all">Todas las categorías</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {anyFilterActive && (
            <button type="button" className="btn btn-ghost btn-sm toolbar-clear" onClick={clearFilters}>
              <X size={14} aria-hidden="true" /> Limpiar
            </button>
          )}
        </div>

        <div className="filter-chips" role="group" aria-label="Filtrar tareas">
          {FILTER_LABELS.map((f) => (
            <button
              key={f.value}
              type="button"
              className={`filter-chip ${filter === f.value ? 'is-active' : ''}`}
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
              <span className="filter-count">{counts[f.value]}</span>
            </button>
          ))}
        </div>
      </div>

      {showEmpty ? (
        <div className="panel panel-empty">
          {state.tasks.length === 0 ? (
            <EmptyState
              icon={List}
              title="Tu lista está despejada"
              description="Añade tu primera tarea. Puede ser algo pequeño: empezar es lo importante."
              action={
                <button type="button" className="btn btn-primary" onClick={() => ui.openTaskForm()}>
                  <Plus size={17} aria-hidden="true" /> Nueva tarea
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={filter === 'done' ? Check : Search}
              title={anyFilterActive ? 'No hay tareas con estos filtros' : 'Nada por aquí'}
              description={
                anyFilterActive
                  ? 'Prueba a cambiar la búsqueda o quitar algún filtro.'
                  : 'Cuando añadas tareas aparecerán en este espacio.'
              }
              action={
                anyFilterActive ? (
                  <button type="button" className="btn btn-soft" onClick={clearFilters}>
                    Limpiar filtros
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => ui.openTaskForm()}>
                    <Plus size={17} aria-hidden="true" /> Nueva tarea
                  </button>
                )
              }
            />
          )}
        </div>
      ) : viewMode === 'list' ? (
        <div className="panel list-panel">
          {groups.map((group) => (
            <section key={group.key} className="task-group" aria-label={group.label}>
              <header className="task-group-head">
                <div className="task-group-title-wrap">
                  <h2 className="task-group-title">{group.label}</h2>
                  <span className="task-group-count">{group.items.length}</span>
                </div>
                {group.key === 'inbox' && (
                  <a className="text-link text-link-sm" href="#/bandeja">
                    Abrir bandeja
                  </a>
                )}
                {group.key === 'overdue' && <span className="group-hint">Se muestran primero para que no se escapen</span>}
              </header>
              <ul className="task-list">
                {group.items.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    showDate={group.key === 'upcoming' || group.key === 'done'}
                  />
                ))}
              </ul>
            </section>
          ))}
          <footer className="panel-foot">
            <span className="panel-caption">
              {groups.reduce((acc, g) => acc + g.items.length, 0)} tareas visibles
            </span>
            <button type="button" className="text-link text-link-btn" onClick={() => ui.openTaskForm()}>
              <Plus size={14} aria-hidden="true" /> Añadir tarea
            </button>
          </footer>
        </div>
      ) : (
        <div className="kanban-wrap">
          <p className="kanban-hint">
            Arrastra las tarjetas entre columnas o usa el selector de cada tarjeta. En «Hechas» se muestran las completadas de los últimos 7 días.
          </p>
          <div className="kanban-board">
            {KANBAN_COLUMNS.map((col) => {
              const items = kanban[col.status === 'todo' ? 'todo' : col.status === 'doing' ? 'doing' : 'done'];
              const isOver = dragOver === col.status;
              return (
                <section
                  key={col.status}
                  className={`kanban-col kanban-${col.status} ${isOver ? 'is-dragover' : ''}`}
                  aria-label={`Columna ${col.title}`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    if (dragOver !== col.status) setDragOver(col.status);
                  }}
                  onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                      setDragOver((current) => (current === col.status ? null : current));
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    handleDrop(col.status);
                  }}
                >
                  <header className="kanban-col-head">
                    <div className="kanban-col-title-wrap">
                      <span className="kanban-dot" aria-hidden="true" />
                      <h2 className="kanban-col-title">{col.title}</h2>
                      <span className="kanban-col-count">{items.length}</span>
                    </div>
                    <p className="kanban-col-hint">{col.hint}</p>
                  </header>

                  <div className="kanban-col-body">
                    {items.length === 0 ? (
                      <div className="kanban-empty">
                        {col.status === 'doing'
                          ? 'Nada en curso. Elige una tarea y céntrate en ella.'
                          : col.status === 'done'
                            ? 'Aún no hay tareas completadas en este periodo.'
                            : dragId
                              ? 'Suelta aquí para moverla'
                              : 'Sin tareas pendientes.'}
                      </div>
                    ) : (
                      items.map((task) => {
                        const done = task.status === 'done';
                        const overdue = !done && Boolean(task.dueDate) && task.dueDate! < today;
                        const goal = task.goalId ? goalMap.get(task.goalId) : undefined;
                        const subtasksDone = task.subtasks.filter((s) => s.done).length;
                        return (
                          <article
                            key={task.id}
                            className={`kanban-card ${done ? 'is-done' : ''} ${overdue ? 'is-overdue' : ''} ${task.status === 'doing' ? 'is-doing' : ''} ${dragId === task.id ? 'is-dragging' : ''}`}
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.setData('text/plain', task.id);
                              event.dataTransfer.effectAllowed = 'move';
                              setDragId(task.id);
                            }}
                            onDragEnd={() => {
                              setDragId(null);
                              setDragOver(null);
                            }}
                          >
                            <div className="kanban-card-head">
                              <button
                                type="button"
                                className={`task-check task-check-sm ${done ? 'is-checked' : ''}`}
                                role="checkbox"
                                aria-checked={done}
                                aria-label={done ? `Marcar «${task.title}» como pendiente` : `Completar «${task.title}»`}
                                onClick={() => actions.toggleTask(task.id)}
                              >
                                <Check size={13} strokeWidth={3.2} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="kanban-card-title"
                                onClick={() => ui.openTaskForm({ task })}
                                title="Editar tarea"
                              >
                                {task.title}
                              </button>
                            </div>

                            {(task.category || goal || task.subtasks.length > 0 || overdue) && (
                              <div className="task-meta kanban-meta">
                                {task.category && <span className="task-category">{task.category}</span>}
                                {goal && (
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
                                  <span className="task-subtasks">
                                    {subtasksDone}/{task.subtasks.length} subtareas
                                  </span>
                                )}
                                {overdue && <span className="task-overdue">Atrasada</span>}
                              </div>
                            )}

                            <div className="kanban-card-foot">
                              <span className={`pill ${done ? 'pill-done' : `pill-${task.priority}`}`}>
                                {done ? 'Hecha' : PRIORITY_LABEL[task.priority]}
                              </span>
                              {task.dueDate && (
                                <span className={`kanban-date ${overdue ? 'is-overdue' : ''}`}>
                                  <CalendarDays size={12} aria-hidden="true" />
                                  {formatBadgeDate(task.dueDate, today)}
                                  {task.dueTime ? ` · ${task.dueTime}` : ''}
                                </span>
                              )}
                              <span className="kanban-grip" aria-hidden="true" title="Arrastrar para mover">
                                <GripVertical size={15} />
                              </span>
                              <select
                                className="kanban-move"
                                value={task.status}
                                onChange={(event) => actions.setTaskStatus(task.id, event.target.value as TaskStatus)}
                                aria-label={`Mover «${task.title}» a otra columna`}
                              >
                                <option value="todo">Por hacer</option>
                                <option value="doing">En curso</option>
                                <option value="done">Hecha</option>
                              </select>
                            </div>
                          </article>
                        );
                      })
                    )}

                    {col.status === 'todo' && (
                      <button
                        type="button"
                        className="kanban-add"
                        onClick={() => ui.openTaskForm()}
                      >
                        <Plus size={15} aria-hidden="true" /> Añadir tarea
                      </button>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
          {kanban.hiddenDone > 0 && filter !== 'done' && (
            <p className="kanban-footnote">
              Hay {kanban.hiddenDone} {kanban.hiddenDone === 1 ? 'tarea completada' : 'tareas completadas'} anterior
              {kanban.hiddenDone === 1 ? '' : 's'} fuera del tablero.{' '}
              <button type="button" className="text-link text-link-btn" onClick={() => setFilter('done')}>
                Ver completadas
              </button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
