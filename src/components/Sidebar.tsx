import {
  CalendarDays,
  ChartColumn,
  House,
  Inbox,
  ListChecks,
  Repeat,
  Settings,
  Target,
} from 'lucide-react';
import type { Route } from '../lib/routes';
import { todayAgenda, inboxTasks } from '../lib/selectors';
import { useApp } from '../lib/store';
import Logo from './Logo';

interface SidebarProps {
  route: Route;
}

const MAIN_NAV = [
  { key: 'hoy', label: 'Mi día', href: '#/hoy', icon: House },
  { key: 'tareas', label: 'Tareas', href: '#/tareas', icon: ListChecks },
  { key: 'habitos', label: 'Hábitos', href: '#/habitos', icon: Repeat },
  { key: 'metas', label: 'Metas', href: '#/metas', icon: Target },
];

const PLAN_NAV = [
  { key: 'calendario', label: 'Calendario', href: '#/calendario', icon: CalendarDays },
  { key: 'estadisticas', label: 'Estadísticas', href: '#/estadisticas', icon: ChartColumn },
  { key: 'bandeja', label: 'Bandeja', href: '#/bandeja', icon: Inbox },
];

export default function Sidebar({ route }: SidebarProps) {
  const { state, today } = useApp();
  const agenda = todayAgenda(state, today);
  const inboxCount = inboxTasks(state).length;
  const name = state.settings.name.trim();

  const isActive = (key: string) => {
    if (key === 'metas') return route.name === 'metas' || route.name === 'meta';
    return route.name === key;
  };

  return (
    <aside className="sidebar">
      <a href="#/hoy" className="sidebar-brand" aria-label="Momentum · Mi día">
        <Logo size={36} />
      </a>

      <nav className="sidebar-nav" aria-label="Navegación principal">
        <p className="nav-label">Espacio</p>
        {MAIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.key}
              href={item.href}
              className={`nav-item ${isActive(item.key) ? 'is-active' : ''}`}
              aria-current={isActive(item.key) ? 'page' : undefined}
            >
              <Icon size={19} strokeWidth={2} aria-hidden="true" />
              <span>{item.label}</span>
            </a>
          );
        })}

        <p className="nav-label nav-label-spaced">Planificación</p>
        {PLAN_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.key);
          return (
            <a
              key={item.key}
              href={item.href}
              className={`nav-item ${active ? 'is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={19} strokeWidth={2} aria-hidden="true" />
              <span>{item.label}</span>
              {item.key === 'bandeja' && inboxCount > 0 && <span className="nav-badge">{inboxCount}</span>}
            </a>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <a href="#/hoy" className="side-progress" aria-label="Ver Mi día">
          <div className="side-progress-head">
            <span>Avance de hoy</span>
            <span className="side-progress-pct">{agenda.pct}%</span>
          </div>
          <div className="bar bar-light" aria-hidden="true">
            <span style={{ width: `${agenda.pct}%` }} />
          </div>
          <p className="side-progress-copy">
            {agenda.totalCount === 0
              ? 'Nada pendiente por ahora.'
              : `${agenda.doneCount} de ${agenda.totalCount} tareas completadas`}
          </p>
        </a>

        <a
          href="#/ajustes"
          className={`nav-item ${route.name === 'ajustes' ? 'is-active' : ''}`}
          aria-current={route.name === 'ajustes' ? 'page' : undefined}
        >
          <Settings size={19} strokeWidth={2} aria-hidden="true" />
          <span>Ajustes</span>
        </a>

        <div className="side-profile">
          <span className="avatar" aria-hidden="true">
            {name ? name.charAt(0).toUpperCase() : 'M'}
          </span>
          <div className="side-profile-copy">
            <span className="side-profile-name">{name || 'Tu espacio personal'}</span>
            <span className="side-profile-sub">Datos solo en este dispositivo</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
