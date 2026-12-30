import { useEffect, useState } from 'react';
import { Bell, Plus, Search } from 'lucide-react';
import {
  notificationPermission,
  notificationsSupported,
  showSystemNotification,
  type PermissionState,
} from '../lib/notify';
import { useApp } from '../lib/store';
import Logo from './Logo';

export default function Topbar() {
  const { ui } = useApp();
  const [permission, setPermission] = useState<PermissionState>(() => notificationPermission());

  useEffect(() => {
    setPermission(notificationPermission());
  }, []);

  const handleBell = async () => {
    if (!notificationsSupported()) {
      ui.toast('Este navegador no admite notificaciones del sistema.');
      return;
    }
    const current = notificationPermission();
    if (current === 'denied') {
      ui.toast('Las notificaciones están bloqueadas. Actívalas desde los ajustes del navegador.');
      setPermission('denied');
      return;
    }
    if (current === 'default') {
      await ui.requestNotifications();
      const updated = notificationPermission();
      setPermission(updated);
      if (updated === 'granted') {
        void showSystemNotification('Momentum', { body: 'Listo. Te avisaremos cuando llegue el momento.' });
      }
      return;
    }
    setPermission(current);
    void showSystemNotification('Momentum', { body: 'Los recordatorios están activos en este dispositivo.' });
    ui.toast('Notificaciones activas: así te avisaremos de tus recordatorios.', { tone: 'success' });
  };

  const bellLabel =
    permission === 'granted'
      ? 'Notificaciones activadas'
      : permission === 'denied'
        ? 'Notificaciones bloqueadas'
        : 'Activar notificaciones';

  return (
    <header className="topbar">
      <a href="#/hoy" className="topbar-brand" aria-label="Momentum · Inicio">
        <Logo size={30} />
      </a>

      <button type="button" className="search-trigger" onClick={ui.openCommand} aria-label="Buscar en Momentum">
        <Search size={17} aria-hidden="true" />
        <span className="search-trigger-text">Buscar tareas, metas o hábitos…</span>
        <kbd>/</kbd>
      </button>

      <div className="topbar-actions">
        <button
          type="button"
          className="icon-btn topbar-search-btn"
          onClick={ui.openCommand}
          aria-label="Buscar"
        >
          <Search size={19} />
        </button>
        <button
          type="button"
          className="icon-btn topbar-bell"
          onClick={handleBell}
          aria-label={bellLabel}
          title={bellLabel}
        >
          <Bell size={19} />
          {permission === 'default' && <span className="bell-dot" aria-hidden="true" />}
        </button>
        <button type="button" className="btn btn-primary topbar-new" onClick={() => ui.openTaskForm()}>
          <Plus size={18} aria-hidden="true" />
          <span className="topbar-new-label">Nueva tarea</span>
        </button>
      </div>
    </header>
  );
}
