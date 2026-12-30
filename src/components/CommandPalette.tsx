import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CalendarDays,
  ChartColumn,
  CornerDownLeft,
  Inbox,
  ListChecks,
  Plus,
  Repeat,
  Search,
  Settings,
  Target,
  House,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { formatBadgeDate } from '../lib/date';
import { comparePendingTasks, inboxTasks, todayAgenda } from '../lib/selectors';
import { useApp } from '../lib/store';
import { PRIORITY_LABEL } from '../lib/types';

interface CommandPaletteProps {
  onClose: () => void;
}

interface CmdItem {
  key: string;
  group: string;
  label: string;
  sub?: string;
  icon: LucideIcon;
  run: () => void;
  keywords?: string;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export default function CommandPalette({ onClose }: CommandPaletteProps) {
  const { state, today, ui, actions } = useApp();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const q = normalize(query.trim());

  const featured = useMemo<CmdItem[]>(() => {
    const agenda = todayAgenda(state, today);
    const inbox = inboxTasks(state);
    const pending = [...agenda.pending, ...inbox].sort(comparePendingTasks).slice(0, 4);
    const goals = state.goals.filter((g) => g.status === 'active').slice(0, 3);
    const items: CmdItem[] = [
      {
        key: 'act-new-task',
        group: 'Acciones',
        label: 'Nueva tarea',
        sub: 'Atajo: N',
        icon: Plus,
        run: () => ui.openTaskForm(),
        keywords: 'crear anadir tarea',
      },
      {
        key: 'act-new-goal',
        group: 'Acciones',
        label: 'Nueva meta',
        icon: Target,
        run: () => ui.openGoalForm(),
        keywords: 'crear objetivo',
      },
      {
        key: 'act-new-habit',
        group: 'Acciones',
        label: 'Nuevo hábito',
        icon: Repeat,
        run: () => ui.openHabitForm(),
        keywords: 'crear rutina',
      },
      { key: 'page-cal', group: 'Ir a', label: 'Calendario', icon: CalendarDays, run: () => ui.navigate('calendario'), keywords: 'agenda mes semana' },
      { key: 'page-stats', group: 'Ir a', label: 'Estadísticas', icon: ChartColumn, run: () => ui.navigate('estadisticas'), keywords: 'progreso graficas' },
    ];
    for (const t of pending) {
      items.push({
        key: `task-${t.id}`,
        group: 'Tareas para hoy',
        label: t.title,
        sub: [t.category, t.dueTime, t.dueDate ? formatBadgeDate(t.dueDate, today) : 'Bandeja'].filter(Boolean).join(' · '),
        icon: ListChecks,
        run: () => ui.openTaskForm({ task: t }),
        keywords: `${t.title} ${t.category ?? ''} ${t.tags.join(' ')}`,
      });
    }
    for (const g of goals) {
      items.push({
        key: `goal-${g.id}`,
        group: 'Tus metas',
        label: g.title,
        sub: `${g.category} · ${g.horizon === 'corto' ? 'Corto plazo' : g.horizon === 'mediano' ? 'Mediano plazo' : 'Largo plazo'}`,
        icon: Target,
        run: () => ui.navigate(`metas/${g.id}`),
        keywords: `${g.title} ${g.category}`,
      });
    }
    return items;
  }, [state, today, ui]);

  const allItems = useMemo<CmdItem[]>(() => {
    const items: CmdItem[] = [];
    const actionsList: CmdItem[] = [
      { key: 'a-task', group: 'Acciones', label: 'Nueva tarea', icon: Plus, run: () => ui.openTaskForm(), keywords: 'crear anadir' },
      { key: 'a-goal', group: 'Acciones', label: 'Nueva meta', icon: Target, run: () => ui.openGoalForm(), keywords: 'crear objetivo' },
      { key: 'a-habit', group: 'Acciones', label: 'Nuevo hábito', icon: Repeat, run: () => ui.openHabitForm(), keywords: 'crear rutina' },
      { key: 'a-series', group: 'Acciones', label: 'Nueva tarea recurrente', icon: Repeat, run: () => ui.openSeriesForm(), keywords: 'crear repetir serie' },
    ];
    const pages: CmdItem[] = [
      { key: 'p-hoy', group: 'Ir a', label: 'Mi día', icon: House, run: () => ui.navigate('hoy'), keywords: 'dashboard inicio hoy' },
      { key: 'p-tareas', group: 'Ir a', label: 'Tareas', icon: ListChecks, run: () => ui.navigate('tareas'), keywords: 'lista kanban pendientes' },
      { key: 'p-habitos', group: 'Ir a', label: 'Hábitos y recurrentes', icon: Repeat, run: () => ui.navigate('habitos'), keywords: 'rachas rutinas' },
      { key: 'p-metas', group: 'Ir a', label: 'Metas', icon: Target, run: () => ui.navigate('metas'), keywords: 'objetivos' },
      { key: 'p-cal', group: 'Ir a', label: 'Calendario', icon: CalendarDays, run: () => ui.navigate('calendario'), keywords: 'agenda mes semana' },
      { key: 'p-stats', group: 'Ir a', label: 'Estadísticas', icon: ChartColumn, run: () => ui.navigate('estadisticas'), keywords: 'progreso graficas' },
      { key: 'p-inbox', group: 'Ir a', label: 'Bandeja de entrada', icon: Inbox, run: () => ui.navigate('bandeja'), keywords: 'inbox ideas' },
      { key: 'p-settings', group: 'Ir a', label: 'Ajustes', icon: Settings, run: () => ui.navigate('ajustes'), keywords: 'configuracion tema' },
    ];
    items.push(...actionsList, ...pages);
    for (const t of state.tasks) {
      items.push({
        key: `task-${t.id}`,
        group: 'Tareas',
        label: t.title,
        sub: [
          t.status === 'done' ? 'Completada' : PRIORITY_LABEL[t.priority],
          t.category,
          t.dueDate ? formatBadgeDate(t.dueDate, today) : 'Bandeja',
        ]
          .filter(Boolean)
          .join(' · '),
        icon: ListChecks,
        run: () => ui.openTaskForm({ task: t }),
        keywords: `${t.title} ${t.category ?? ''} ${t.tags.join(' ')} ${t.notes ?? ''} ${PRIORITY_LABEL[t.priority]}`,
      });
    }
    for (const g of state.goals) {
      items.push({
        key: `goal-${g.id}`,
        group: 'Metas',
        label: g.title,
        sub: `${g.category} · ${g.status === 'done' ? 'Completada' : 'En curso'}`,
        icon: Target,
        run: () => ui.navigate(`metas/${g.id}`),
        keywords: `${g.title} ${g.category} ${g.description ?? ''}`,
      });
    }
    for (const h of state.habits) {
      items.push({
        key: `habit-${h.id}`,
        group: 'Hábitos',
        label: h.name,
        sub: h.note,
        icon: Repeat,
        run: () => ui.navigate('habitos'),
        keywords: `${h.name} ${h.note ?? ''}`,
      });
    }
    return items;
  }, [state, today, ui]);

  const results = useMemo(() => {
    const list = q ? allItems.filter((item) => normalize(`${item.label} ${item.keywords ?? ''}`).includes(q)) : featured;
    return list.slice(0, q ? 22 : 14);
  }, [q, allItems, featured]);

  const grouped = useMemo(() => {
    const groups: { name: string; items: { item: CmdItem; index: number }[] }[] = [];
    results.forEach((item, index) => {
      let group = groups.find((g) => g.name === item.group);
      if (!group) {
        group = { name: item.group, items: [] };
        groups.push(group);
      }
      group.items.push({ item, index });
    });
    return groups;
  }, [results]);

  useEffect(() => {
    setActive(0);
  }, [q]);

  useEffect(() => {
    if (active >= results.length) setActive(Math.max(0, results.length - 1));
  }, [results.length, active]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const runItem = (item: CmdItem) => {
    onClose();
    item.run();
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = results[active];
      if (item) runItem(item);
    } else if (event.key === 'Tab') {
      event.preventDefault();
    }
  };

  return createPortal(
    <div
      className="cmdk-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="cmdk-panel" role="dialog" aria-modal="true" aria-label="Buscador y acciones" ref={panelRef}>
        <div className="cmdk-input-row">
          <Search size={19} aria-hidden="true" />
          <input
            ref={inputRef}
            className="cmdk-input"
            placeholder="Busca tareas, metas, hábitos o acciones…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            autoComplete="off"
            spellCheck={false}
            aria-label="Buscar"
          />
          <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Cerrar buscador">
            <X size={17} />
          </button>
        </div>

        <div className="cmdk-list" ref={listRef} role="listbox" aria-label="Resultados">
          {results.length === 0 && (
            <div className="cmdk-empty">
              <p>Sin resultados para «{query}».</p>
              <span>Prueba con el título de una tarea, una meta o una sección.</span>
            </div>
          )}
          {grouped.map((group) => (
            <div key={group.name} className="cmdk-group">
              <p className="cmdk-group-label">{group.name}</p>
              {group.items.map(({ item, index }) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    data-index={index}
                    role="option"
                    aria-selected={index === active}
                    className={`cmdk-item ${index === active ? 'is-active' : ''}`}
                    onMouseMove={() => setActive(index)}
                    onClick={() => runItem(item)}
                  >
                    <span className="cmdk-item-icon">
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <span className="cmdk-item-copy">
                      <span className="cmdk-item-label">{item.label}</span>
                      {item.sub && <span className="cmdk-item-sub">{item.sub}</span>}
                    </span>
                    <ArrowRight size={15} className="cmdk-item-arrow" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <footer className="cmdk-footer">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navegar
          </span>
          <span>
            <kbd>
              <CornerDownLeft size={12} aria-hidden="true" />
            </kbd>{' '}
            abrir
          </span>
          <span>
            <kbd>esc</kbd> cerrar
          </span>
          <span className="cmdk-footer-spacer" />
          <button
            type="button"
            className="cmdk-quick"
            disabled={!query.trim()}
            onClick={() => {
              const idea = query.trim();
              if (!idea) return;
              actions.captureInbox(idea);
              setQuery('');
              onClose();
              ui.toast('Idea guardada en la bandeja de entrada', { tone: 'success' });
            }}
            title="Guardar el texto como idea en la bandeja"
          >
            <Inbox size={14} aria-hidden="true" /> Guardar en bandeja
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
