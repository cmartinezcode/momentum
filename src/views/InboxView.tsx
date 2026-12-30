import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CornerDownLeft,
  Inbox,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { addDays, formatBadgeDate, formatShortDate } from '../lib/date';
import { inboxTasks, localDate } from '../lib/selectors';
import { useApp } from '../lib/store';
import { PRIORITY_LABEL, type Task } from '../lib/types';
import EmptyState from '../components/EmptyState';
import ViewHeader from '../components/ViewHeader';

export default function InboxView() {
  const { state, today, actions, ui } = useApp();
  const [title, setTitle] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const items = useMemo(() => inboxTasks(state), [state]);
  const tomorrow = addDays(today, 1);
  const oldest = items.length ? items[items.length - 1] : null;

  const handleCapture = (event: FormEvent) => {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    actions.captureInbox(clean);
    setTitle('');
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1100);
  };

  const schedule = (task: Task, date: string) => {
    const snapshot = state;
    actions.assignInbox(task.id, date);
    ui.toast(`«${task.title}» programada para ${formatBadgeDate(date, today).toLowerCase()}`, {
      tone: 'success',
      action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
    });
  };

  const complete = (task: Task) => {
    const snapshot = state;
    actions.toggleTask(task.id);
    ui.toast('Idea completada y archivada', {
      tone: 'success',
      action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
    });
  };

  const remove = (task: Task) => {
    const snapshot = state;
    actions.deleteTask(task.id);
    ui.toast('Idea eliminada de la bandeja', {
      action: { label: 'Deshacer', onClick: () => actions.replaceState(snapshot) },
    });
  };

  return (
    <div className="view inbox-view">
      <ViewHeader
        eyebrow="Suelta lo que tienes en la cabeza"
        title="Bandeja de entrada"
        subtitle="Captura ideas y pendientes en segundos, sin decidir todavía cuándo hacerlos. Cuando tengas un momento, prográmalos o conviértelos en tareas con contexto."
      >
        <button type="button" className="btn btn-soft" onClick={() => ui.openTaskForm({ defaults: { dueDate: null } })}>
          <Plus size={16} aria-hidden="true" /> Añadir con detalles
        </button>
      </ViewHeader>

      <form className={`inbox-capture ${justSaved ? 'is-saved' : ''}`} onSubmit={handleCapture}>
        <span className="inbox-capture-icon" aria-hidden="true">
          {justSaved ? <Check size={21} /> : <Inbox size={21} />}
        </span>
        <div className="inbox-capture-field">
          <label htmlFor="inbox-capture-input" className="sr-only">
            Capturar una idea o pendiente
          </label>
          <input
            id="inbox-capture-input"
            className="inbox-capture-input"
            placeholder="Escribe una idea, un pendiente, algo que no quieres olvidar…"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={160}
            autoComplete="off"
          />
          <p className="inbox-capture-hint">
            {justSaved ? 'Guardado. Lo tienes en la bandeja, sin fecha ni presión.' : 'Pulsa Enter para guardar. Sin fecha, sin prioridad, sin fricción.'}
          </p>
        </div>
        <button type="submit" className="btn btn-primary inbox-capture-submit" disabled={!title.trim()}>
          {justSaved ? 'Guardado' : 'Guardar idea'} <CornerDownLeft size={15} aria-hidden="true" />
        </button>
      </form>

      <div className="inbox-layout">
        <section className="panel inbox-panel" aria-labelledby="inbox-list-title">
          <header className="section-head">
            <div>
              <p className="section-eyebrow">Sin fecha asignada</p>
              <h2 id="inbox-list-title" className="section-title">
                Ideas por organizar <span className="section-count">{items.length}</span>
              </h2>
            </div>
            {items.length > 0 && <span className="section-hint">Programa cada idea cuando estés listo.</span>}
          </header>

          {items.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={justSaved ? '¡Guardado! Tu bandeja está al día' : 'Bandeja despejada'}
              description="Cuando tengas una idea o un pendiente sin fecha, escríbelo arriba. No hace falta decidir nada más ahora."
            />
          ) : (
            <ul className="inbox-list">
              {items.map((task) => {
                const capturedDay = localDate(task.createdAt);
                return (
                  <li key={task.id} className="inbox-item">
                    <div className="inbox-item-top">
                      <button
                        type="button"
                        className="task-check"
                        role="checkbox"
                        aria-checked={false}
                        aria-label={`Completar y archivar «${task.title}»`}
                        title="Completar y archivar"
                        onClick={() => complete(task)}
                      >
                        <Check size={15} strokeWidth={3.2} aria-hidden="true" />
                      </button>
                      <div className="inbox-item-copy">
                        <button type="button" className="inbox-item-title" onClick={() => ui.openTaskForm({ task })}>
                          {task.title}
                        </button>
                        {task.notes && <p className="inbox-item-notes">{task.notes}</p>}
                        <div className="inbox-item-meta">
                          <span className={`pill pill-${task.priority}`}>{PRIORITY_LABEL[task.priority]}</span>
                          {task.category && <span className="task-category">{task.category}</span>}
                          {task.tags.map((tag) => (
                            <span key={tag} className="tag-chip tag-chip-static">
                              #{tag}
                            </span>
                          ))}
                          <span className="inbox-item-date">Capturada {formatBadgeDate(capturedDay, today).toLowerCase()}</span>
                        </div>
                      </div>
                      <div className="inbox-item-icons">
                        <button
                          type="button"
                          className="icon-btn icon-btn-sm"
                          aria-label={`Editar «${task.title}»`}
                          title="Abrir y editar"
                          onClick={() => ui.openTaskForm({ task })}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-sm icon-btn-danger"
                          aria-label={`Eliminar «${task.title}»`}
                          title="Eliminar idea"
                          onClick={() => remove(task)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    <div className="inbox-item-actions">
                      <span className="inbox-actions-label">Programar para</span>
                      <button type="button" className="chip chip-date" onClick={() => schedule(task, today)}>
                        Hoy
                      </button>
                      <button type="button" className="chip chip-date" onClick={() => schedule(task, tomorrow)}>
                        Mañana
                      </button>
                      <label className="inbox-date-field">
                        <CalendarDays size={14} aria-hidden="true" />
                        <span className="sr-only">Elegir otra fecha para {task.title}</span>
                        <input
                          type="date"
                          className="inbox-date-input"
                          value=""
                          min={today}
                          onChange={(event) => {
                            if (event.target.value) schedule(task, event.target.value);
                          }}
                          aria-label={`Elegir otra fecha para ${task.title}`}
                        />
                      </label>
                      <button type="button" className="inbox-more-link" onClick={() => ui.openTaskForm({ task })}>
                        Añadir hora, meta o subtareas <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {items.length > 0 && (
            <footer className="panel-foot">
              <span className="panel-caption">
                {items.length} {items.length === 1 ? 'idea esperando' : 'ideas esperando'} · la más antigua, del{' '}
                {oldest ? formatShortDate(localDate(oldest.createdAt), today) : '—'}
              </span>
              <button type="button" className="text-link text-link-btn" onClick={() => ui.openTaskForm({ defaults: { dueDate: null } })}>
                <Plus size={14} aria-hidden="true" /> Añadir con más detalle
              </button>
            </footer>
          )}
        </section>

        <aside className="inbox-side">
          <section className="panel inbox-guide">
            <p className="section-eyebrow">Método sencillo</p>
            <h2 className="section-title section-title-sm">
              <Sparkles size={17} aria-hidden="true" /> Captura ahora, decide después
            </h2>
            <ol className="inbox-steps">
              <li>
                <span className="inbox-step-num">1</span>
                <div>
                  <strong>Suelta la idea</strong>
                  <p>Escribe solo el título. No pierdas el momento pensando en fechas ni categorías.</p>
                </div>
              </li>
              <li>
                <span className="inbox-step-num">2</span>
                <div>
                  <strong>Dale un lugar</strong>
                  <p>Cuando puedas, prográmala para hoy, mañana u otro día. Si necesita contexto, ábrela y añade meta, hora o subtareas.</p>
                </div>
              </li>
              <li>
                <span className="inbox-step-num">3</span>
                <div>
                  <strong>Actúa en tu día</strong>
                  <p>Al asignarle fecha aparecerá automáticamente en Mi día y en el calendario.</p>
                </div>
              </li>
            </ol>
            <div className="inbox-tip">
              <Inbox size={16} aria-hidden="true" />
              <p>
                Una bandeja vacía no es el objetivo. El objetivo es que nada importante se quede dando vueltas en tu cabeza.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
