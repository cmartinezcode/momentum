import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ListChecks,
  Plus,
  Repeat,
  Target,
  X,
} from 'lucide-react';
import { addDays, todayIso } from '../lib/date';
import { useApp } from '../lib/store';
import {
  CATEGORIES,
  REMINDER_OPTIONS,
  type Priority,
  type Task,
  type TaskDraft,
} from '../lib/types';
import Modal from './Modal';
import RecurrenceFields, {
  defaultRecurrenceUI,
  uiToRecurrence,
  type RecurrenceUIState,
} from './RecurrenceFields';

interface TaskFormProps {
  task?: Task;
  defaults?: Partial<TaskDraft>;
  onClose: () => void;
}

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Media' },
  { value: 'baja', label: 'Baja' },
];

export default function TaskForm({ task, defaults, onClose }: TaskFormProps) {
  const { state, today, actions, ui } = useApp();
  const editing = Boolean(task);
  const todayValue = today || todayIso();

  const [title, setTitle] = useState(task?.title ?? defaults?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? defaults?.notes ?? '');
  const [priority, setPriority] = useState<Priority>(task?.priority ?? defaults?.priority ?? 'media');
  const [category, setCategory] = useState(task?.category ?? defaults?.category ?? '');
  const [dueDate, setDueDate] = useState<string | null>(task?.dueDate ?? defaults?.dueDate ?? null);
  const [dueTime, setDueTime] = useState(task?.dueTime ?? defaults?.dueTime ?? '');
  const [reminderMin, setReminderMin] = useState<number | null>(task?.reminderMin ?? defaults?.reminderMin ?? null);
  const [goalId, setGoalId] = useState(task?.goalId ?? defaults?.goalId ?? '');
  const [milestoneId, setMilestoneId] = useState(task?.milestoneId ?? defaults?.milestoneId ?? '');
  const [tags, setTags] = useState<string[]>(task?.tags ?? defaults?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [subtasks, setSubtasks] = useState<{ id?: string; title: string; done?: boolean }[]>(
    task?.subtasks ?? defaults?.subtasks ?? [],
  );
  const [subtaskInput, setSubtaskInput] = useState('');
  const [recUI, setRecUI] = useState<RecurrenceUIState>(() =>
    defaultRecurrenceUI(todayValue, 'none'),
  );

  const hasAdvancedValues =
    editing &&
    Boolean(
      task?.notes ||
        task?.category ||
        task?.tags.length ||
        task?.subtasks.length ||
        task?.goalId ||
        task?.dueTime ||
        task?.reminderMin != null ||
        task?.seriesId,
    );
  const [showMore, setShowMore] = useState(hasAdvancedValues || Boolean(defaults?.goalId || defaults?.dueTime));

  const series = task?.seriesId ? state.series.find((s) => s.id === task.seriesId) : undefined;

  const categoryOptions = useMemo(() => {
    const list = [...CATEGORIES];
    if (category && !list.includes(category)) list.unshift(category);
    return list;
  }, [category]);

  const selectedGoal = state.goals.find((g) => g.id === goalId) ?? null;
  const quickTomorrow = addDays(todayValue, 1);

  const advancedCount =
    (notes.trim() ? 1 : 0) +
    (category ? 1 : 0) +
    (tags.length ? 1 : 0) +
    (subtasks.length ? 1 : 0) +
    (goalId ? 1 : 0) +
    (dueTime ? 1 : 0) +
    (reminderMin != null ? 1 : 0) +
    (!editing && recUI.preset !== 'none' ? 1 : 0);

  const setDate = (value: string | null) => {
    setDueDate(value);
    if (!value) {
      setDueTime('');
      setReminderMin(null);
    }
  };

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

  const handleTagKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag();
    } else if (event.key === 'Backspace' && !tagInput && tags.length) {
      setTags(tags.slice(0, -1));
    }
  };

  const addSubtask = () => {
    const clean = subtaskInput.trim();
    if (!clean) return;
    setSubtasks([...subtasks, { title: clean, done: false }]);
    setSubtaskInput('');
  };

  const handleSubtaskKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addSubtask();
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const recurrence = !editing ? uiToRecurrence(recUI, dueDate ?? todayValue) : null;
    const draft: TaskDraft = {
      title,
      notes,
      priority,
      category,
      tags,
      subtasks: subtasks.map((s) => ({ id: s.id, title: s.title, done: Boolean(s.done) })),
      goalId: goalId || null,
      milestoneId: goalId ? milestoneId || null : null,
      dueDate,
      dueTime: dueDate ? dueTime || null : null,
      reminderMin: dueDate && dueTime ? reminderMin : null,
      recurrence,
    };
    if (task) {
      actions.updateTask(task.id, draft);
      ui.toast('Tarea actualizada', { tone: 'success' });
    } else if (recurrence) {
      actions.addTask(draft);
      const dayCount = recurrence.daysOfWeek?.length ?? 1;
      ui.toast(
        recurrence.kind === 'weekly' && dayCount > 1
          ? 'Tarea recurrente creada · aparecerá cada semana en los días elegidos'
          : 'Tarea recurrente creada · las próximas fechas ya están planificadas',
        { tone: 'success' },
      );
    } else {
      actions.addTask(draft);
      ui.toast(dueDate ? 'Tarea añadida' : 'Tarea guardada en la bandeja', { tone: 'success' });
    }
    onClose();
  };

  const formId = 'task-form';

  return (
    <Modal
      title={editing ? 'Editar tarea' : 'Nueva tarea'}
      subtitle={editing ? undefined : 'Añade solo lo esencial. Los detalles pueden esperar.'}
      onClose={onClose}
      size="lg"
      footer={
        <div className="form-footer-inner">
          <span className="form-footer-hint">
            {dueDate ? (
              <>
                <CalendarDays size={14} aria-hidden="true" /> Se guardará para el{' '}
                {dueDate === todayValue ? 'hoy' : dueDate === quickTomorrow ? 'mañana' : dueDate.split('-').reverse().join('/')}
              </>
            ) : (
              'Sin fecha: se guardará en la bandeja de entrada'
            )}
          </span>
          <div className="form-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" form={formId} className="btn btn-primary" disabled={!title.trim()}>
              {editing ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </div>
      }
    >
      <form id={formId} className="form task-form" onSubmit={handleSubmit} noValidate>
        {series && (
          <div className="form-banner">
            <Repeat size={16} aria-hidden="true" />
            <div className="form-banner-copy">
              <strong>Forma parte de «{series.title}»</strong>
              <span>Los cambios aquí solo se aplican a esta fecha.</span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onClose();
                ui.openSeriesForm(series);
              }}
            >
              Editar serie
            </button>
          </div>
        )}

        <div className="title-field">
          <label htmlFor="task-title" className="sr-only">
            Título de la tarea
          </label>
          <input
            id="task-title"
            data-autofocus
            className="title-input"
            placeholder="¿Qué quieres hacer?"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={160}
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
            <label className="field-label" htmlFor="task-time">
              Hora <span className="field-optional">(opcional)</span>
            </label>
            <input
              id="task-time"
              type="time"
              className="input"
              value={dueTime}
              disabled={!dueDate}
              onChange={(event) => setDueTime(event.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <span className="field-label">Fecha</span>
          <div className="date-row">
            <div className="date-chips">
              <button
                type="button"
                className={`chip chip-date ${dueDate === todayValue ? 'is-active' : ''}`}
                onClick={() => setDate(todayValue)}
              >
                Hoy
              </button>
              <button
                type="button"
                className={`chip chip-date ${dueDate === quickTomorrow ? 'is-active' : ''}`}
                onClick={() => setDate(quickTomorrow)}
              >
                Mañana
              </button>
              <button
                type="button"
                className={`chip chip-date ${dueDate === null ? 'is-active' : ''}`}
                onClick={() => setDate(null)}
              >
                Sin fecha
              </button>
            </div>
            <label className="date-native">
              <CalendarDays size={16} aria-hidden="true" />
              <span className="sr-only">Elegir fecha</span>
              <input
                type="date"
                value={dueDate ?? ''}
                onChange={(event) => setDate(event.target.value || null)}
              />
            </label>
          </div>
          {!dueDate && (
            <p className="field-hint">Sin fecha, la tarea queda en la Bandeja de entrada para organizarla después.</p>
          )}
        </div>

        <button
          type="button"
          className={`more-toggle ${showMore ? 'is-open' : ''}`}
          onClick={() => setShowMore((v) => !v)}
          aria-expanded={showMore}
          aria-controls="task-more-fields"
        >
          <span className="more-toggle-label">
            <span>{showMore ? 'Menos opciones' : 'Más opciones'}</span>
            {!showMore && advancedCount > 0 && <span className="count-badge">{advancedCount}</span>}
          </span>
          <ChevronDown size={17} aria-hidden="true" />
        </button>

        {showMore && (
          <div id="task-more-fields" className="form-more">
            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="task-category">
                  Categoría
                </label>
                <select
                  id="task-category"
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
                <label className="field-label" htmlFor="task-tags">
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
                    id="task-tags"
                    className="tag-input"
                    placeholder={tags.length ? 'Añadir…' : 'Añade etiquetas y pulsa Enter'}
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    onKeyDown={handleTagKey}
                    onBlur={addTag}
                    maxLength={24}
                  />
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="task-goal">
                  <Target size={14} aria-hidden="true" /> Vincular a una meta
                </label>
                <select
                  id="task-goal"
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
                {goalId && (
                  <p className="field-hint">Cada tarea completada acerca esta meta a su objetivo.</p>
                )}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="task-milestone">
                  Hito <span className="field-optional">(opcional)</span>
                </label>
                <select
                  id="task-milestone"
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
                {selectedGoal && selectedGoal.milestones.length === 0 && (
                  <p className="field-hint">Esta meta aún no tiene hitos. Puedes añadirlos desde su detalle.</p>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="task-reminder">
                  <Bell size={14} aria-hidden="true" /> Recordatorio
                </label>
                <select
                  id="task-reminder"
                  className="select"
                  value={reminderMin === null ? '' : String(reminderMin)}
                  disabled={!dueDate || !dueTime}
                  onChange={(event) =>
                    setReminderMin(event.target.value === '' ? null : Number(event.target.value))
                  }
                >
                  {REMINDER_OPTIONS.map((option) => (
                    <option key={String(option.value)} value={option.value === null ? '' : String(option.value)}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {(!dueDate || !dueTime) && (
                  <p className="field-hint">Añade fecha y hora para activar el recordatorio.</p>
                )}
              </div>

              {!editing ? (
                <RecurrenceFields
                  value={recUI}
                  onChange={setRecUI}
                  startDate={dueDate ?? todayValue}
                  allowNone
                  idPrefix="task"
                />
              ) : (
                <div className="field">
                  <span className="field-label">
                    <Repeat size={14} aria-hidden="true" /> Repetición
                  </span>
                  <p className="field-static">
                    {series
                      ? 'Se gestiona desde la serie recurrente.'
                      : 'Esta tarea no se repite. Para crear una recurrente, añade una nueva tarea con repetición.'}
                  </p>
                </div>
              )}
            </div>

            <div className="field">
              <span className="field-label">
                <ListChecks size={14} aria-hidden="true" /> Subtareas
                {subtasks.length > 0 && (
                  <span className="field-count">
                    {subtasks.filter((s) => s.done).length}/{subtasks.length}
                  </span>
                )}
              </span>
              {subtasks.length > 0 && (
                <ul className="subtask-edit-list">
                  {subtasks.map((sub, index) => (
                    <li key={sub.id ?? `new-${index}`} className={sub.done ? 'is-done' : ''}>
                      <button
                        type="button"
                        className={`mini-check ${sub.done ? 'is-checked' : ''}`}
                        aria-label={sub.done ? `Marcar «${sub.title}» como pendiente` : `Completar «${sub.title}»`}
                        aria-pressed={Boolean(sub.done)}
                        onClick={() =>
                          setSubtasks(subtasks.map((s, i) => (i === index ? { ...s, done: !s.done } : s)))
                        }
                      >
                        {sub.done && <Check size={12} strokeWidth={3} />}
                      </button>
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
                  onKeyDown={handleSubtaskKey}
                  maxLength={120}
                />
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={addSubtask}
                  disabled={!subtaskInput.trim()}
                >
                  <Plus size={15} aria-hidden="true" /> Añadir
                </button>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="task-notes">
                Notas
              </label>
              <textarea
                id="task-notes"
                className="textarea"
                rows={3}
                placeholder="Contexto, enlaces o detalles que te ayuden a empezar…"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={1200}
              />
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
