import { useState, type FormEvent } from 'react';
import { todayIso } from '../lib/date';
import { useApp } from '../lib/store';
import {
  HABIT_COLORS,
  type Habit,
  type HabitColor,
  type HabitDraft,
  type Recurrence,
} from '../lib/types';
import ColorPicker from './ColorPicker';
import Modal from './Modal';
import RecurrenceFields, {
  recurrenceToUI,
  uiToRecurrence,
  type RecurrenceUIState,
} from './RecurrenceFields';

interface HabitFormProps {
  habit?: Habit;
  onClose: () => void;
}

const COLOR_LABELS: Record<string, string> = {
  green: 'Verde',
  violet: 'Violeta',
  amber: 'Ámbar',
  blue: 'Azul',
  rose: 'Rosa',
};

export default function HabitForm({ habit, onClose }: HabitFormProps) {
  const { actions, ui, today } = useApp();
  const editing = Boolean(habit);
  const startDate = habit?.recurrence.startDate ?? (today || todayIso());

  const [name, setName] = useState(habit?.name ?? '');
  const [note, setNote] = useState(habit?.note ?? '');
  const [color, setColor] = useState<HabitColor>(habit?.color ?? 'green');
  const [recUI, setRecUI] = useState<RecurrenceUIState>(() =>
    recurrenceToUI(habit?.recurrence ?? { kind: 'daily', interval: 1, startDate }, startDate),
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const recurrence: Recurrence =
      uiToRecurrence(recUI, startDate) ?? { kind: 'daily', interval: 1, startDate };
    const draft: HabitDraft = { name, note, color, recurrence };
    if (habit) {
      actions.updateHabit(habit.id, draft);
      ui.toast('Hábito actualizado', { tone: 'success' });
    } else {
      actions.addHabit(draft);
      ui.toast('Hábito creado. Aparecerá en tu día cuando toque.', { tone: 'success' });
    }
    onClose();
  };

  const formId = 'habit-form';

  return (
    <Modal
      title={editing ? 'Editar hábito' : 'Nuevo hábito'}
      subtitle={editing ? undefined : 'Pequeño, repetible y fácil de recordar.'}
      onClose={onClose}
      size="md"
      footer={
        <div className="form-footer-inner">
          <span className="form-footer-hint">Las rachas se calculan solas según su frecuencia.</span>
          <div className="form-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" form={formId} className="btn btn-primary" disabled={!name.trim()}>
              {editing ? 'Guardar cambios' : 'Crear hábito'}
            </button>
          </div>
        </div>
      }
    >
      <form id={formId} className="form" onSubmit={handleSubmit} noValidate>
        <div className="title-field">
          <label htmlFor="habit-name" className="sr-only">
            Nombre del hábito
          </label>
          <input
            id="habit-name"
            data-autofocus
            className="title-input"
            placeholder="Ej. Leer 20 minutos"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={90}
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="habit-note">
            Nota <span className="field-optional">(opcional)</span>
          </label>
          <input
            id="habit-note"
            className="input"
            placeholder="Una pista para no fallar: cuándo, dónde o cómo lo harás"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={160}
          />
        </div>

        <div className="form-grid-2 form-grid-align-end">
          <div className="field">
            <span className="field-label">Color</span>
            <ColorPicker
              colors={HABIT_COLORS}
              value={color}
              onChange={(c) => setColor(c as HabitColor)}
              labels={COLOR_LABELS}
            />
          </div>
          <RecurrenceFields
            value={recUI}
            onChange={setRecUI}
            startDate={startDate}
            showWeekly={false}
            idPrefix="habit"
          />
        </div>
        {!editing && (
          <p className="field-hint">El seguimiento empieza hoy. Podrás marcar los días que correspondan según tu frecuencia.</p>
        )}
      </form>
    </Modal>
  );
}
