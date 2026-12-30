import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Bell, CalendarDays, ChevronDown, ListChecks, Plus, Repeat, Target, X } from 'lucide-react';
import { todayIso } from '../lib/date';
import { useApp } from '../lib/store';
import {
  CATEGORIES,
  REMINDER_OPTIONS,
  type Priority,
  type SeriesDraft,
  type TaskSeries,
} from '../lib/types';
import Modal from './Modal';
import RecurrenceFields, {
  defaultRecurrenceUI,
  recurrenceToUI,
  uiToRecurrence,
  type RecurrenceUIState,
} from './RecurrenceFields';

interface SeriesFormProps {
  series?: TaskSeries;
  onClose: () => void;
}

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Media' },
  { value: 'baja', label: 'Baja' },
];

export default function SeriesForm({ series, onClose }: SeriesFormProps) {
  const { state, actions, ui, today } = useApp();
  const editing = Boolean(series);
  const todayValue = today || todayIso();
  const startDate = series?.recurrence.startDate ?? todayValue;

  const [title, setTitle] = useState(series?.title ?? '');
  const [priority, setPriority] = useState<Priority>(series?.priority ?? 'media');
  const [start, setStart] = useState(startDate);
  const [dueTime, setDueTime] = useState(series?.dueTime ?? '');
  const [reminderMin, setReminderMin] = useState<number | null>(series?.reminderMin ?? null);
  const [category, setCategory] = useState(series?.category ?? '');
  const [tags, setTags] = useState<string[]>(series?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [goalId, setGoalId] = useState(series?.goalId ?? '');
  const [milestoneId, setMilestoneId] = useState(series?.milestoneId ?? '');
  const [notes, setNotes] = useState(series?.notes ?? '');
  const [subtasks, setSubtasks] = useState<{ id?: string; title: string }[]>(
    series?.subtasks.map((s) => ({ id: s.id, title: s.title })) ?? [],
  );
  const [subtaskInput, setSubtaskInput] = useState('');
  const [recUI, setRecUI] = useState<RecurrenceUIState>(() =>
    series
      ? recurrenceToUI(series.recurrence, startDate)
      : defaultRecurrenceUI(startDate, 'weekly'),
  );

  const hasAdvanced = Boolean(
    editing &&
      (series?.category ||
        series?.tags.length ||
        series?.subtasks.length ||
        series?.goalId ||
        series?.reminderMin != null ||
        series?.notes),
  );
  const [showMore, setShowMore] = useState(hasAdvanced);

  const categoryOptions = useMemo(() => {
    const list = [...CATEGORIES];
    if (category && !list.includes(category)) list.unshift(category);
    return list;
  }, [category]);

  const selectedGoal = state.goals.find((g) => g.id === goalId) ?? null;

  const addTag = () => {
    const clean = tagInput.trim().replace(/^#/, '').slice(0, 24);
    if (!clean) {
      setTagInput('');
      return;
    }
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase()) && tags.length < 8) {
      setTags([...tags, clean]);
    }
    setTagInput('');
  };

  const addSubtask = () => {
    const clean = subtaskInput.trim();
    if (!clean) return;
    setSubtasks([...subtasks, { title: clean }]);
    setSubtaskInput('');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const recurrence = uiToRecurrence(recUI, start || todayValue);
    if (!recurrence) return;
    const draft: SeriesDraft = {
      title,
      notes,
      priority,
      category,
      tags,
      subtasks: subtasks.map((s) => ({ id: s.id, title: s.title })),
      goalId: goalId || null,
      milestoneId: goalId ? milestoneId || null : null,
      dueTime: dueTime || null,
      reminderMin: dueTime ? reminderMin : null,
      recurrence,
      active: series ? series.active : true,
    };
    if (series) {
      actions.updateSeries(series.id, draft);
      ui.toast('Serie actualizada. Las próximas fechas se han regenerado.', { tone: 'success' });
    } else {
      actions.addSeries(draft);
      ui.toast('Tarea recurrente creada · las próximas fechas ya están planificadas', { tone: 'success' });
    }
    onClose();
  };

  const advancedCount =
    (category ? 1 : 0) +
    (tags.length ? 1 : 0) +
    (subtasks.length ? 1 : 0) +
    (goalId ? 1 : 0) +
    (reminderMin != null ? 1 : 0) +
    (notes.trim() ? 1 : 0);

  const formId = 'series-form';

  return (
    <Modal
      title={editing ? 'Editar tarea recurrente' : 'Nueva tarea recurrente'}
      subtitle={
        editing
          ? 'Las fechas futuras se recalcularán. El historial completado se conserva.'
          : 'Se repetirá automáticamente sin duplicar registros.'
      }
      onClose={onClose}
      size="lg"
      footer={
        <div className="form-footer-inner">
          <span className="form-footer-hint">
            <Repeat size={14} aria-hidden="true" /> Las instancias se generan solas en tu agenda.
          </span>
          <div className="form-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" form={formId} className="btn btn-primary" disabled={!title.trim()}>
              {editing ? 'Guardar cambios' : 'Crear recurrente'}
            </button>
          </div>
        </div>
      }
    >
      <form id={formId} className="form" onSubmit={handleSubmit} noValidate>
        <div className="title-field">
          <label htmlFor="series-title" className="sr-only">
            Título de la tarea recurrente
          </label>
          <input
            id="series-title"
            data-autofocus
            className="title-input"
            placeholder="Ej. Revisión semanal"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            autoComplete="off"
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <span className="field-label">Prioridad</span>
            <div className="segmented priority-seg" role="group" aria-label="Prioridad">
              {PRIORITIES.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  className={`seg-option prio-${p.value} ${priority === p.value ? 'is-active' : ''}`}
                  aria-pressed={priority === p.value}
                  onClick={() => setPriority(p.value)}
                >
                  <span className="prio-dot" aria-hidden="true" />
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="series-time">
              Hora <span className="field-optional">(opcional)</span>
            </label>
            <input
              id="series-time"
              type="time"
              className="input"
              value={dueTime}
              onChange={(event) => setDueTime(event.target.value)}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="series-start">
              <CalendarDays size={14} aria-hidden="true" /> Empieza el
            </label>
            <input
              id="series-start"
              type="date"
              className="input"
              value={start}
              onChange={(event) => setStart(event.target.value || todayValue)}
            />
            <p className="field-hint">
              {start <= todayValue
                ? 'La primera fecha se calcula desde hoy.'
                : 'Las fechas anteriores a este día no se generarán.'}
            </p>
          </div>
          <RecurrenceFields value={recUI} onChange={setRecUI} startDate={start || todayValue} idPrefix="series" />
        </div>

        <button
          type="button"
          className={`more-toggle ${showMore ? 'is-open' : ''}`}
          onClick={() => setShowMore((v) => !v)}
          aria-expanded={showMore}
          aria-controls="series-more-fields"
        >
          <span className="more-toggle-label">
            <span>{showMore ? 'Menos opciones' : 'Más opciones'}</span>
            {!showMore && advancedCount > 0 && <span className="count-badge">{advancedCount}</span>}
          </span>
          <ChevronDown size={17} aria-hidden="true" />
        </button>

        {showMore && (
          <div id="series-more-fields" className="form-more">
            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="series-category">
                  Categoría
                </label>
                <select
                  id="series-category"
                  className="select"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">Sin categoría</option>
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="series-tags">
                  Etiquetas
                </label>
                <div className="tag-input-wrap">
                  {tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      #{tag}
                      <button
                        type="button"
                        aria-label={`Quitar etiqueta ${tag}`}
                        onClick={() => setTags(tags.filter((t) => t !== tag))}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                  <input
                    id="series-tags"
                    className="tag-input"
                    placeholder={tags.length ? 'Añadir…' : 'Añade etiquetas y pulsa Enter'}
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ',') {
                        event.preventDefault();
                        addTag();
                      }
                    }}
                    onBlur={addTag}
                    maxLength={24}
                  />
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="series-goal">
                  <Target size={14} aria-hidden="true" /> Vincular a una meta
                </label>
                <select
                  id="series-goal"
                  className="select"
                  value={goalId}
                  onChange={(event) => {
                    setGoalId(event.target.value);
                    setMilestoneId('');
                  }}
                >
                  <option value="">Sin meta</option>
                  {state.goals.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.title}
                      {goal.status === 'done' ? ' · completada' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="series-milestone">
                  Hito <span className="field-optional">(opcional)</span>
                </label>
                <select
                  id="series-milestone"
                  className="select"
                  value={milestoneId}
                  disabled={!selectedGoal}
                  onChange={(event) => setMilestoneId(event.target.value)}
                >
                  <option value="">Sin hito</option>
                  {selectedGoal?.milestones.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="series-reminder">
                <Bell size={14} aria-hidden="true" /> Recordatorio
              </label>
              <select
                id="series-reminder"
                className="select"
                value={reminderMin === null ? '' : String(reminderMin)}
                disabled={!dueTime}
                onChange={(event) => setReminderMin(event.target.value === '' ? null : Number(event.target.value))}
              >
                {REMINDER_OPTIONS.map((option) => (
                  <option key={String(option.value)} value={option.value === null ? '' : String(option.value)}>
                    {option.label}
                  </option>
                ))}
              </select>
              {!dueTime && <p className="field-hint">Indica una hora para activar el recordatorio.</p>}
            </div>

            <div className="field">
              <span className="field-label">
                <ListChecks size={14} aria-hidden="true" /> Subtareas de cada repetición
              </span>
              {subtasks.length > 0 && (
                <ul className="subtask-edit-list">
                  {subtasks.map((sub, index) => (
                    <li key={sub.id ?? `new-${index}`}>
                      <span className="subtask-edit-title">{sub.title}</span>
                      <button
                        type="button"
                        className="row-remove"
                        aria-label={`Eliminar subtarea ${sub.title}`}
                        onClick={() => setSubtasks(subtasks.filter((_, i) => i !== index))}
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="add-line">
                <input
                  className="input"
                  placeholder="Añadir un paso pequeño…"
                  value={subtaskInput}
                  onChange={(event) => setSubtaskInput(event.target.value)}
                  onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                    if (event.key === 'Enter' || event.key === ',') {
                      event.preventDefault();
                      addSubtask();
                    }
                  }}
                  maxLength={120}
                />
                <button type="button" className="btn btn-soft btn-sm" onClick={addSubtask} disabled={!subtaskInput.trim()}>
                  <Plus size={15} aria-hidden="true" /> Añadir
                </button>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="series-notes">
                Notas
              </label>
              <textarea
                id="series-notes"
                className="textarea"
                rows={3}
                placeholder="Detalles que se copiarán en cada repetición…"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={1000}
              />
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
