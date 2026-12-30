import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import {
  AppContext,
  useMomentumEngine,
  type AppContextValue,
  type AppUi,
  type ConfirmOptions,
  type TaskFormOptions,
} from '../lib/store';
import { useHashRoute } from '../lib/routes';
import { dueReminders } from '../lib/selectors';
import {
  isNativeApp,
  onNotificationTap,
  requestNotificationPermission,
  showSystemNotification,
  syncNativeReminders,
} from '../lib/notify';
import type { Goal, Habit, TaskSeries } from '../lib/types';
import { formatLongDate } from '../lib/date';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import MobileNav from '../components/MobileNav';
import TaskForm from '../components/TaskForm';
import GoalForm from '../components/GoalForm';
import HabitForm from '../components/HabitForm';
import SeriesForm from '../components/SeriesForm';
import CommandPalette from '../components/CommandPalette';
import ConfirmDialog from '../components/ConfirmDialog';
import ToastStack, { type ToastItem } from '../components/ToastStack';
import EmptyState from '../components/EmptyState';
import TodayView from '../views/TodayView';
import TasksView from '../views/TasksView';
import HabitsView from '../views/HabitsView';
import GoalsView from '../views/GoalsView';
import GoalDetailView from '../views/GoalDetailView';
import CalendarView from '../views/CalendarView';
import StatsView from '../views/StatsView';
import InboxView from '../views/InboxView';
import SettingsView from '../views/SettingsView';

interface TaskFormState extends TaskFormOptions {
  key: number;
}
interface GoalFormState {
  key: number;
  goal?: Goal;
}
interface HabitFormState {
  key: number;
  habit?: Habit;
}
interface SeriesFormState {
  key: number;
  series?: TaskSeries;
}

export default function App() {
  const { state, today, actions } = useMomentumEngine();
  const { route, navigate } = useHashRoute();

  const [taskForm, setTaskForm] = useState<TaskFormState | null>(null);
  const [goalForm, setGoalForm] = useState<GoalFormState | null>(null);
  const [habitForm, setHabitForm] = useState<HabitFormState | null>(null);
  const [seriesForm, setSeriesForm] = useState<SeriesFormState | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const keyRef = useRef(0);
  const toastIdRef = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const firedRef = useRef<Set<string>>(new Set());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, options?: { action?: { label: string; onClick: () => void }; tone?: 'default' | 'success' }) => {
      toastIdRef.current += 1;
      const id = `toast-${toastIdRef.current}`;
      const item: ToastItem = { id, message, tone: options?.tone, action: options?.action };
      setToasts((prev) => [...prev.slice(-3), item]);
      window.setTimeout(() => dismissToast(id), options?.action ? 6500 : 4200);
    },
    [dismissToast],
  );

  const ui = useMemo<AppUi>(
    () => ({
      openTaskForm(options) {
        keyRef.current += 1;
        setTaskForm({ ...(options ?? {}), key: keyRef.current });
      },
      openGoalForm(goal) {
        keyRef.current += 1;
        setGoalForm({ key: keyRef.current, goal });
      },
      openHabitForm(habit) {
        keyRef.current += 1;
        setHabitForm({ key: keyRef.current, habit });
      },
      openSeriesForm(series) {
        keyRef.current += 1;
        setSeriesForm({ key: keyRef.current, series });
      },
      openCommand() {
        setCommandOpen(true);
      },
      confirm(options) {
        setConfirmState(options);
      },
      toast: pushToast,
      navigate,
      async requestNotifications() {
        const result = await requestNotificationPermission();
        if (result === 'granted') {
          pushToast('Notificaciones activadas', { tone: 'success' });
        } else if (result === 'denied') {
          pushToast('Permiso denegado. Puedes activarlo desde los ajustes del navegador.');
        } else if (result === 'unsupported') {
          pushToast('Este navegador no admite notificaciones del sistema.');
        } else {
          pushToast('No se concedió el permiso de notificaciones.');
        }
      },
    }),
    [navigate, pushToast],
  );

  const ctx = useMemo<AppContextValue>(() => ({ state, today, actions, ui }), [state, today, actions, ui]);

  // Theme: follows settings (light / dark / system) and keeps the browser chrome in sync.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const mode = state.settings.theme;
      const dark = mode === 'dark' || (mode === 'system' && media.matches);
      const root = document.documentElement;
      root.dataset.theme = dark ? 'dark' : 'light';
      root.style.colorScheme = dark ? 'dark' : 'light';
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', dark ? '#16121f' : '#f8f5fc');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [state.settings.theme]);

  // Reveal the app once React has painted, hiding the static boot screen.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('app-ready');
    const boot = document.getElementById('boot-screen');
    const timer = window.setTimeout(() => boot?.remove(), 600);
    return () => window.clearTimeout(timer);
  }, []);

  // Scroll to top and keep the document title in Spanish for each route.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route.raw]);

  useEffect(() => {
    const goalTitle = route.name === 'meta' ? state.goals.find((g) => g.id === route.id)?.title : '';
    const titles: Record<string, string> = {
      hoy: 'Mi día',
      tareas: 'Tareas',
      habitos: 'Hábitos y recurrentes',
      metas: 'Metas',
      meta: goalTitle || 'Meta',
      calendario: 'Calendario',
      estadisticas: 'Estadísticas',
      bandeja: 'Bandeja de entrada',
      ajustes: 'Ajustes',
      unknown: 'Página no encontrada',
    };
    document.title = `${titles[route.name] ?? 'Momentum'} · Momentum`;
  }, [route.name, route.id, state.goals]);

  // Reminders: in-app toast + system notification when a task enters its reminder window.
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const due = dueReminders(stateRef.current, now).filter((task) => !firedRef.current.has(task.id));
      if (due.length === 0) return;
      const ids = due.map((task) => task.id);
      ids.forEach((id) => firedRef.current.add(id));
      for (const task of due) {
        const timePrefix = task.dueTime ? `${task.dueTime} · ` : '';
        pushToast(`Recordatorio: ${task.title}`, {
          action: { label: 'Ver tarea', onClick: () => ui.openTaskForm({ task }) },
        });
        if (!isNativeApp()) {
          void showSystemNotification('Momentum · Recordatorio', {
            body: `${timePrefix}${task.title}`,
            tag: `momentum-reminder-${task.id}`,
            data: { url: '/#/hoy' },
          });
        }
      }
      actions.markReminderFired(ids);
    };
    check();
    const interval = window.setInterval(check, 15_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [actions, pushToast, ui]);

  // Android shell: mirror pending reminders into AlarmManager and open tasks from notifications.
  useEffect(() => {
    void syncNativeReminders(state.tasks);
  }, [state.tasks]);

  useEffect(() => {
    return onNotificationTap((taskId) => {
      const task = stateRef.current.tasks.find((item) => item.id === taskId);
      if (task) ui.openTaskForm({ task });
    });
  }, [ui]);

  // Keyboard shortcuts: N (new task), / or Ctrl/Cmd+K (command palette).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable),
      );
      const overlayOpen =
        commandOpen || Boolean(taskForm) || Boolean(goalForm) || Boolean(habitForm) || Boolean(seriesForm) || Boolean(confirmState);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!overlayOpen) setCommandOpen(true);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (typing) return;
      if (event.key === '/') {
        event.preventDefault();
        if (!overlayOpen) setCommandOpen(true);
        return;
      }
      if ((event.key === 'n' || event.key === 'N') && !overlayOpen) {
        event.preventDefault();
        ui.openTaskForm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, taskForm, goalForm, habitForm, seriesForm, confirmState, ui]);

  // PWA shortcut: /?action=new-task opens the task form once, then cleans the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'new-task') {
      ui.openTaskForm();
      params.delete('action');
      const query = params.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gentle online/offline feedback.
  useEffect(() => {
    const onOnline = () => pushToast('De vuelta en línea', { tone: 'success' });
    const onOffline = () => pushToast('Sin conexión · Momentum sigue funcionando en este dispositivo');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [pushToast]);

  const view = (() => {
    switch (route.name) {
      case 'hoy':
        return <TodayView />;
      case 'tareas':
        return <TasksView />;
      case 'habitos':
        return <HabitsView />;
      case 'metas':
        return <GoalsView />;
      case 'meta':
        return <GoalDetailView key={route.id} goalId={route.id ?? ''} />;
      case 'calendario':
        return <CalendarView />;
      case 'estadisticas':
        return <StatsView />;
      case 'bandeja':
        return <InboxView />;
      case 'ajustes':
        return <SettingsView />;
      default:
        return (
          <div className="view">
            <div className="panel panel-empty">
              <EmptyState
                icon={Compass}
                tone="lavender"
                title="Esta página no existe"
                description="Puede que el enlace haya cambiado. Vuelve a Mi día para seguir con lo tuyo."
                action={
                  <a href="#/hoy" className="btn btn-primary">
                    Volver a Mi día
                  </a>
                }
              />
            </div>
          </div>
        );
    }
  })();

  return (
    <AppContext.Provider value={ctx}>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <div className="app-shell">
        <Sidebar route={route} />
        <div className="app-main">
          <Topbar />
          <main id="contenido" className="app-content" tabIndex={-1}>
            {view}
            <footer className="app-footer">
              <span>Momentum · Espacio personal</span>
              <span>{formatLongDate(today, today)}</span>
            </footer>
          </main>
        </div>
        <MobileNav route={route} />
      </div>

      {taskForm && (
        <TaskForm
          key={`task-form-${taskForm.key}`}
          task={taskForm.task}
          defaults={taskForm.defaults}
          onClose={() => setTaskForm(null)}
        />
      )}
      {goalForm && (
        <GoalForm key={`goal-form-${goalForm.key}`} goal={goalForm.goal} onClose={() => setGoalForm(null)} />
      )}
      {habitForm && (
        <HabitForm key={`habit-form-${habitForm.key}`} habit={habitForm.habit} onClose={() => setHabitForm(null)} />
      )}
      {seriesForm && (
        <SeriesForm
          key={`series-form-${seriesForm.key}`}
          series={seriesForm.series}
          onClose={() => setSeriesForm(null)}
        />
      )}
      {commandOpen && <CommandPalette onClose={() => setCommandOpen(false)} />}
      {confirmState && <ConfirmDialog {...confirmState} onClose={() => setConfirmState(null)} />}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </AppContext.Provider>
  );
}
