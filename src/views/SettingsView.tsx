import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Bell,
  BellRing,
  Check,
  Database,
  Download,
  HardDrive,
  Info,
  Keyboard,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { formatShortDate } from '../lib/date';
import {
  checkNotificationPermission,
  isNativeApp,
  notificationPermission,
  notificationsSupported,
  requestNotificationPermission,
  showSystemNotification,
  syncNativeReminders,
  type PermissionState,
} from '../lib/notify';
import { normalizeState, serializeState } from '../lib/storage';
import { useApp } from '../lib/store';
import type { MomentumState, ThemeMode } from '../lib/types';
import Logo from '../components/Logo';
import ViewHeader from '../components/ViewHeader';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const THEME_OPTIONS: { value: ThemeMode; label: string; description: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Claro', description: 'Lavanda y luz, como una mañana tranquila.', icon: Sun },
  { value: 'dark', label: 'Oscuro', description: 'Ciruela profunda para trabajar de noche.', icon: Moon },
  { value: 'system', label: 'Sistema', description: 'Se adapta a la preferencia de tu dispositivo.', icon: Monitor },
];

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

export default function SettingsView() {
  const { state, today, actions, ui } = useApp();
  const [name, setName] = useState(state.settings.name);
  const [permission, setPermission] = useState<PermissionState>(() => notificationPermission());
  const [importError, setImportError] = useState('');
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isStandalone());
  const [requesting, setRequesting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeApp = isNativeApp();

  useEffect(() => {
    setName(state.settings.name);
  }, [state.settings.name]);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void checkNotificationPermission().then((next) => {
        if (alive) setPermission(next);
      });
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      alive = false;
      window.removeEventListener('focus', refresh);
    };
  }, []);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const saveName = (event: FormEvent) => {
    event.preventDefault();
    const clean = name.trim().slice(0, 40);
    actions.updateSettings({ name: clean });
    setName(clean);
    ui.toast(clean ? `Listo, ${clean}. Así te saludaremos.` : 'Nombre guardado. Usaremos un saludo neutro.', { tone: 'success' });
  };

  const changeTheme = (theme: ThemeMode) => {
    actions.updateSettings({ theme });
    const label = THEME_OPTIONS.find((t) => t.value === theme)?.label ?? theme;
    ui.toast(`Tema ${label.toLowerCase()} aplicado`, { tone: 'success' });
  };

  const enableNotifications = async () => {
    if (!notificationsSupported()) {
      ui.toast('Este entorno no admite notificaciones del navegador. La app Android usa notificaciones locales.');
      setPermission('unsupported');
      return;
    }
    if (permission === 'denied') {
      ui.toast('Las notificaciones están bloqueadas. Actívalas desde los ajustes del navegador o del sistema.');
      return;
    }
    setRequesting(true);
    const result = await requestNotificationPermission();
    setPermission(result);
    setRequesting(false);
    if (result === 'granted') {
      void syncNativeReminders(state.tasks);
      void showSystemNotification('Momentum', {
        body: 'Recordatorios activos. Te avisaremos cuando llegue el momento de una tarea.',
        tag: 'momentum-welcome',
      });
      ui.toast('Recordatorios activados', { tone: 'success' });
    } else if (result === 'denied') {
      ui.toast('No se concedió permiso para mostrar notificaciones.');
    }
  };

  const exportData = () => {
    try {
      const blob = new Blob([serializeState(state)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `momentum-copia-${today}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      ui.toast('Copia de seguridad descargada', { tone: 'success' });
    } catch {
      ui.toast('No se pudo exportar la copia. Inténtalo de nuevo.');
    }
  };

  const handleImportFile = async (file: File) => {
    setImportError('');
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const next: MomentumState = normalizeState(parsed);
      const snapshot = state;
      actions.replaceState(next);
      ui.toast('Copia importada. Tus datos se han restaurado.', {
        tone: 'success',
        action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'El archivo no tiene un formato válido.';
      setImportError(detail);
      ui.toast('No se pudo importar la copia');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const loadDemo = () => {
    ui.confirm({
      title: 'Cargar espacio de ejemplo',
      message:
        'Se reemplazarán tus tareas, hábitos y metas actuales por un espacio de demostración con datos de ejemplo. Si quieres conservar lo tuyo, exporta antes una copia.',
      confirmLabel: 'Cargar ejemplo',
      tone: 'primary',
      onConfirm: () => {
        actions.loadDemo();
        ui.navigate('hoy');
        ui.toast('Espacio de ejemplo cargado. Explora con calma.', { tone: 'success' });
      },
    });
  };

  const resetAll = () => {
    ui.confirm({
      title: 'Empezar de cero',
      message:
        'Se borrarán todas tus tareas, hábitos, metas, recurrentes y ajustes de este dispositivo. Esta acción no se puede deshacer salvo que tengas una copia de seguridad.',
      confirmLabel: 'Borrar todo y empezar de cero',
      tone: 'danger',
      onConfirm: () => {
        actions.resetAll();
        ui.navigate('hoy');
        ui.toast('Espacio reiniciado. Un lienzo en blanco para empezar.');
      },
    });
  };

  const installApp = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstalled(true);
      ui.toast('Momentum instalada en tu dispositivo', { tone: 'success' });
    }
    setInstallEvent(null);
  };

  const permissionLabel =
    permission === 'granted'
      ? 'Recordatorios activados'
      : permission === 'denied'
        ? 'Notificaciones bloqueadas'
        : permission === 'unsupported'
          ? 'No disponible en este entorno'
          : 'Aún sin activar';

  const totalItems = state.tasks.length + state.habits.length + state.goals.length + state.series.length;

  return (
    <div className="view settings-view">
      <ViewHeader
        eyebrow="Hazlo tuyo"
        title="Configuración"
        subtitle="Ajusta cómo se ve y se comporta Momentum. Tus datos son tuyos y se quedan en este dispositivo."
      />

      <div className="settings-grid">
        <div className="settings-col">
          <section className="panel settings-panel" aria-labelledby="settings-profile-title">
            <header className="section-head">
              <div>
                <p className="section-eyebrow">Perfil</p>
                <h2 id="settings-profile-title" className="section-title">
                  <UserRound size={18} aria-hidden="true" /> ¿Cómo te llamamos?
                </h2>
              </div>
            </header>
            <form className="settings-profile-form" onSubmit={saveName}>
              <span className="avatar avatar-lg" aria-hidden="true">
                {name.trim() ? name.trim().charAt(0).toUpperCase() : 'M'}
              </span>
              <div className="settings-profile-field">
                <label htmlFor="settings-name" className="field-label">
                  Tu nombre <span className="field-optional">(opcional)</span>
                </label>
                <div className="settings-inline-form">
                  <input
                    id="settings-name"
                    className="input"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Ej. Lucía"
                    maxLength={40}
                    autoComplete="given-name"
                  />
                  <button type="submit" className="btn btn-soft" disabled={name.trim() === state.settings.name.trim()}>
                    Guardar
                  </button>
                </div>
                <p className="field-hint">Lo usamos solo para saludarte al abrir Mi día. Puedes dejarlo vacío.</p>
              </div>
            </form>
          </section>

          <section className="panel settings-panel" aria-labelledby="settings-theme-title">
            <header className="section-head">
              <div>
                <p className="section-eyebrow">Apariencia</p>
                <h2 id="settings-theme-title" className="section-title">
                  <Palette size={18} aria-hidden="true" /> Tema de la interfaz
                </h2>
              </div>
            </header>
            <div className="theme-grid" role="radiogroup" aria-label="Tema de la interfaz">
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = state.settings.theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`theme-option ${active ? 'is-active' : ''}`}
                    onClick={() => changeTheme(option.value)}
                  >
                    <span className="theme-option-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="theme-option-copy">
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                    <span className="theme-option-check" aria-hidden="true">
                      {active && <Check size={13} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="panel settings-panel" aria-labelledby="settings-notify-title">
            <header className="section-head">
              <div>
                <p className="section-eyebrow">Avisos</p>
                <h2 id="settings-notify-title" className="section-title">
                  <BellRing size={18} aria-hidden="true" /> Recordatorios
                </h2>
              </div>
              <span className={`status-badge ${permission === 'granted' ? 'is-active' : 'is-paused'}`}>
                <span className="status-dot" aria-hidden="true" /> {permissionLabel}
              </span>
            </header>
            <p className="settings-copy">
              Momentum puede avisarte cuando se acerque una tarea con hora y recordatorio. Los avisos se calculan en tu dispositivo:
              no enviamos nada a ningún servidor.
            </p>
            <div className="settings-notify-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={enableNotifications}
                disabled={requesting || permission === 'granted' || permission === 'unsupported'}
              >
                <Bell size={16} aria-hidden="true" />
                {permission === 'granted'
                  ? 'Recordatorios activos'
                  : requesting
                    ? 'Solicitando permiso…'
                    : permission === 'denied'
                      ? 'Permiso bloqueado'
                      : 'Activar recordatorios'}
              </button>
              <p className="settings-small">
                {permission === 'granted'
                  ? 'Te avisaremos cuando llegue el momento. Puedes desactivarlo desde los ajustes del navegador o del sistema.'
                  : permission === 'denied'
                    ? 'Para activarlos, permite las notificaciones para Momentum desde los ajustes del navegador o del sistema.'
                    : 'Para recibir avisos, concede el permiso cuando el sistema te lo pida.'}
              </p>
            </div>
          </section>
        </div>

        <div className="settings-col">
          <section className="panel settings-panel" aria-labelledby="settings-data-title">
            <header className="section-head">
              <div>
                <p className="section-eyebrow">Datos y privacidad</p>
                <h2 id="settings-data-title" className="section-title">
                  <Database size={18} aria-hidden="true" /> Tus datos, en tu dispositivo
                </h2>
              </div>
            </header>
            <div className="privacy-note">
              <ShieldCheck size={18} aria-hidden="true" />
              <p>
                Momentum funciona sin cuentas ni servidores. Todo se guarda localmente en este dispositivo. Exporta una copia si vas a
                cambiar de equipo o quieres tener un respaldo.
              </p>
            </div>
            <div className="data-summary">
              <div>
                <strong>{state.tasks.length}</strong>
                <span>tareas</span>
              </div>
              <div>
                <strong>{state.habits.length}</strong>
                <span>hábitos</span>
              </div>
              <div>
                <strong>{state.goals.length}</strong>
                <span>metas</span>
              </div>
              <div>
                <strong>{state.series.length}</strong>
                <span>recurrentes</span>
              </div>
            </div>
            <div className="settings-data-actions">
              <button type="button" className="btn btn-soft" onClick={exportData}>
                <Download size={16} aria-hidden="true" /> Exportar copia
              </button>
              <button type="button" className="btn btn-soft" onClick={() => fileInputRef.current?.click()}>
                <Upload size={16} aria-hidden="true" /> Importar copia
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                aria-label="Elegir archivo de copia de seguridad"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleImportFile(file);
                }}
              />
            </div>
            {importError && (
              <p className="settings-error" role="alert">
                No se pudo importar: {importError}
              </p>
            )}
            <p className="settings-small">
              La copia incluye {totalItems} elementos y tus preferencias. Formato JSON legible, compatible con esta versión de Momentum.
            </p>
            <div className="settings-danger-zone">
              <div>
                <h3>Espacio de ejemplo</h3>
                <p>Reemplaza tus datos por el espacio de demostración con historial y metas de ejemplo.</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={loadDemo}>
                <RefreshCw size={14} aria-hidden="true" /> Cargar ejemplo
              </button>
            </div>
            <div className="settings-danger-zone settings-danger-strong">
              <div>
                <h3>Empezar de cero</h3>
                <p>Borra todo lo que hay en este dispositivo. Exporta antes una copia si quieres conservarlo.</p>
              </div>
              <button type="button" className="btn btn-danger-ghost btn-sm" onClick={resetAll}>
                <Trash2 size={14} aria-hidden="true" /> Borrar todo
              </button>
            </div>
          </section>

          <section className="panel settings-panel settings-install-panel" aria-labelledby="settings-install-title">
            <header className="section-head">
              <div>
                <p className="section-eyebrow">Siempre a mano</p>
                <h2 id="settings-install-title" className="section-title">
                  <Smartphone size={18} aria-hidden="true" /> Lleva Momentum contigo
                </h2>
              </div>
              <span className="apk-version">v1.0</span>
            </header>

            <div className="apk-card">
              <span className="apk-card-icon" aria-hidden="true">
                <Smartphone size={22} />
              </span>
              <div className="apk-card-copy">
                <strong>Momentum para Android</strong>
                <span>APK · v1.0 · Android 6.0 o superior · 6,3 MB</span>
              </div>
              {nativeApp ? (
                <span className="install-badge apk-native-badge">
                  <Check size={15} aria-hidden="true" /> Ya estás en la app
                </span>
              ) : (
                <a
                  className="btn btn-primary apk-download-btn"
                  href="/downloads/momentum-android.apk"
                  download="momentum-android.apk"
                  onClick={() => ui.toast('Descargando Momentum para Android…', { tone: 'success' })}
                >
                  <Download size={16} aria-hidden="true" /> Descargar APK
                </a>
              )}
            </div>
            <p className="settings-small apk-card-note">
              {nativeApp
                ? 'Esta es la app nativa: los recordatorios se programan en tu dispositivo y funciona sin conexión.'
                : 'Si tu móvil lo pide, permite instalar apps desde esta fuente. También puedes instalarla como app web (PWA) sin descargar nada.'}
            </p>

            <div className="apk-divider" aria-hidden="true" />

            <div className="settings-install-block">
              <p className="settings-copy settings-copy-tight">
                {installed
                  ? 'Ya estás usando Momentum como aplicación instalada. Funciona sin conexión y se abre como una app nativa.'
                  : 'O instálala como aplicación web en tu móvil u ordenador para abrirla con un toque y trabajar sin conexión.'}
              </p>
              <div className="settings-install-row">
                {installed ? (
                  <span className="install-badge">
                    <Check size={15} aria-hidden="true" /> Instalada y lista sin conexión
                  </span>
                ) : installEvent ? (
                  <button type="button" className="btn btn-soft" onClick={installApp}>
                    <Download size={16} aria-hidden="true" /> Instalar aplicación web
                  </button>
                ) : (
                  <span className="install-hint">
                    <HardDrive size={15} aria-hidden="true" /> Usa el menú de tu navegador («Instalar app» o «Añadir a pantalla de inicio»).
                  </span>
                )}
              </div>
            </div>
          </section>

          <section className="panel settings-about" aria-labelledby="settings-about-title">
            <div className="settings-about-brand">
              <Logo size={36} />
              <span className="about-version">v1.0.0</span>
            </div>
            <h2 id="settings-about-title" className="settings-about-title">
              Menos pendientes en tu cabeza. Más objetivos cumplidos.
            </h2>
            <p className="settings-about-copy">
              Momentum nace de una idea sencilla: una app de productividad debe simplificarte la vida, no convertirse en otra tarea
              que administrar. Por eso conecta tus metas con tus tareas diarias y te muestra solo lo que necesitas para avanzar.
            </p>
            <div className="settings-about-details">
              <span>
                <Sparkles size={14} aria-hidden="true" /> Dirección visual: Soft Modern · Lavanda y salvia
              </span>
              <span>
                <Info size={14} aria-hidden="true" /> Tipografía: Manrope · Iconos: Lucide
              </span>
              <span>
                <ShieldCheck size={14} aria-hidden="true" /> Sin cuentas, sin rastreo, sin anuncios
              </span>
            </div>
            <div className="shortcuts-card">
              <h3>
                <Keyboard size={15} aria-hidden="true" /> Atajos de teclado
              </h3>
              <ul>
                <li>
                  <span>Nueva tarea</span>
                  <span>
                    <kbd>N</kbd>
                  </span>
                </li>
                <li>
                  <span>Buscar o ejecutar una acción</span>
                  <span>
                    <kbd>/</kbd> o <kbd>Ctrl</kbd> <kbd>K</kbd>
                  </span>
                </li>
                <li>
                  <span>Cerrar ventanas y menús</span>
                  <span>
                    <kbd>Esc</kbd>
                  </span>
                </li>
              </ul>
            </div>
            <p className="settings-about-foot">Hecho con calma para personas que quieren avanzar sin vivir corriendo.</p>
            <p className="settings-last-date">Última fecha de referencia: {formatShortDate(today, today)}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
