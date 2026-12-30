import { useEffect, useState } from 'react';
import {
  CalendarDays,
  ChartColumn,
  House,
  Inbox,
  LayoutGrid,
  ListChecks,
  Plus,
  Repeat,
  Settings,
  Target,
} from 'lucide-react';
import type { Route } from '../lib/routes';
import { inboxTasks } from '../lib/selectors';
import { useApp } from '../lib/store';
import Modal from './Modal';

interface MobileNavProps {
  route: Route;
}

export default function MobileNav({ route }: MobileNavProps) {
  const { state, ui } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);
  const inboxCount = inboxTasks(state).length;

  useEffect(() => {
    setMoreOpen(false);
  }, [route.raw]);

  const moreActive = ['habitos', 'calendario', 'estadisticas', 'bandeja', 'ajustes'].includes(route.name);
  const goalsActive = route.name === 'metas' || route.name === 'meta';

  const links = [
    { href: '#/habitos', label: 'Hábitos', sub: 'Rachas y recurrencias', icon: Repeat, badge: 0 },
    { href: '#/calendario', label: 'Calendario', sub: 'Mes, semana y día', icon: CalendarDays, badge: 0 },
    { href: '#/estadisticas', label: 'Estadísticas', sub: 'Tu evolución', icon: ChartColumn, badge: 0 },
    { href: '#/bandeja', label: 'Bandeja', sub: 'Ideas sin fecha', icon: Inbox, badge: inboxCount },
    { href: '#/ajustes', label: 'Ajustes', sub: 'Tema, datos y copias', icon: Settings, badge: 0 },
  ];

  return (
    <>
      <nav className="mobile-nav" aria-label="Navegación principal">
        <a href="#/hoy" className={`mobile-nav-item ${route.name === 'hoy' ? 'is-active' : ''}`} aria-current={route.name === 'hoy' ? 'page' : undefined}>
          <House size={20} aria-hidden="true" />
          <span>Mi día</span>
        </a>
        <a href="#/tareas" className={`mobile-nav-item ${route.name === 'tareas' ? 'is-active' : ''}`} aria-current={route.name === 'tareas' ? 'page' : undefined}>
          <ListChecks size={20} aria-hidden="true" />
          <span>Tareas</span>
        </a>
        <button type="button" className="mobile-nav-fab" onClick={() => ui.openTaskForm()} aria-label="Nueva tarea">
          <Plus size={24} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <a href="#/metas" className={`mobile-nav-item ${goalsActive ? 'is-active' : ''}`} aria-current={goalsActive ? 'page' : undefined}>
          <Target size={20} aria-hidden="true" />
          <span>Metas</span>
        </a>
        <button
          type="button"
          className={`mobile-nav-item ${moreActive ? 'is-active' : ''} ${moreOpen ? 'is-open' : ''}`}
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
        >
          <LayoutGrid size={20} aria-hidden="true" />
          <span>Más</span>
        </button>
      </nav>

      {moreOpen && (
        <Modal title="Explorar" subtitle="Planifica, revisa y ajusta tu espacio." onClose={() => setMoreOpen(false)} variant="sheet" size="md">
          <div className="more-grid">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <a key={item.href} href={item.href} className="more-link" onClick={() => setMoreOpen(false)}>
                  <span className="more-link-icon">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span className="more-link-copy">
                    <span className="more-link-title">{item.label}</span>
                    <span className="more-link-sub">{item.sub}</span>
                  </span>
                  {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
                </a>
              );
            })}
          </div>
          <div className="more-actions">
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => {
                setMoreOpen(false);
                ui.openGoalForm();
              }}
            >
              <Target size={16} aria-hidden="true" /> Nueva meta
            </button>
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => {
                setMoreOpen(false);
                ui.openHabitForm();
              }}
            >
              <Repeat size={16} aria-hidden="true" /> Nuevo hábito
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
