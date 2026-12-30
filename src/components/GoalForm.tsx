import { useState, type FormEvent } from 'react';
import { CalendarDays } from 'lucide-react';
import { useApp } from '../lib/store';
import {
  GOAL_COLORS,
  HORIZON_LABEL,
  type Goal,
  type GoalColor,
  type GoalDraft,
  type GoalHorizon,
} from '../lib/types';
import ColorPicker from './ColorPicker';
import Modal from './Modal';

interface GoalFormProps {
  goal?: Goal;
  onClose: () => void;
}

const GOAL_CATEGORIES = ['Personal', 'Profesional', 'Salud', 'Aprendizaje', 'Finanzas', 'Hogar', 'Social'];
const COLOR_LABELS: Record<string, string> = {
  violet: 'Violeta',
  green: 'Verde',
  amber: 'Ámbar',
  rose: 'Rosa',
  blue: 'Azul',
};
const HORIZONS: { value: GoalHorizon; hint: string }[] = [
  { value: 'corto', hint: 'Hasta 1 mes' },
  { value: 'mediano', hint: '1 a 6 meses' },
  { value: 'largo', hint: 'Más de 6 meses' },
];

export default function GoalForm({ goal, onClose }: GoalFormProps) {
  const { actions, ui } = useApp();
  const editing = Boolean(goal);
  const [title, setTitle] = useState(goal?.title ?? '');
  const [description, setDescription] = useState(goal?.description ?? '');
  const [category, setCategory] = useState(goal?.category ?? 'Personal');
  const [horizon, setHorizon] = useState<GoalHorizon>(goal?.horizon ?? 'mediano');
  const [color, setColor] = useState<GoalColor>(goal?.color ?? 'violet');
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? '');

  const categoryOptions = GOAL_CATEGORIES.includes(category) ? GOAL_CATEGORIES : [category, ...GOAL_CATEGORIES];

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const draft: GoalDraft = {
      title,
      description,
      category,
      horizon,
      color,
      targetDate: targetDate || null,
    };
    if (goal) {
      actions.updateGoal(goal.id, draft);
      ui.toast('Meta actualizada', { tone: 'success' });
      onClose();
    } else {
      const id = actions.addGoal(draft);
      onClose();
      if (id) {
        ui.navigate(`metas/${id}`);
        ui.toast('Meta creada. Añade hitos y tareas para ponerla en marcha.', { tone: 'success' });
      }
    }
  };

  const formId = 'goal-form';

  return (
    <Modal
      title={editing ? 'Editar meta' : 'Nueva meta'}
      subtitle={
        editing
          ? undefined
          : 'Define a dónde quieres llegar. Después la dividiremos en pasos pequeños.'
      }
      onClose={onClose}
      size="md"
      footer={
        <div className="form-footer-inner">
          <span className="form-footer-hint">El progreso se calcula con sus hitos y tareas vinculadas.</span>
          <div className="form-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" form={formId} className="btn btn-primary" disabled={!title.trim()}>
              {editing ? 'Guardar cambios' : 'Crear meta'}
            </button>
          </div>
        </div>
      }
    >
      <form id={formId} className="form" onSubmit={handleSubmit} noValidate>
        <div className="title-field">
          <label htmlFor="goal-title" className="sr-only">
            Título de la meta
          </label>
          <input
            id="goal-title"
            data-autofocus
            className="title-input"
            placeholder="¿Qué quieres conseguir?"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="goal-description">
            Descripción <span className="field-optional">(opcional)</span>
          </label>
          <textarea
            id="goal-description"
            className="textarea"
            rows={3}
            placeholder="¿Por qué te importa esta meta? ¿Qué significará haberla cumplido?"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={600}
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="goal-category">
              Categoría
            </label>
            <select
              id="goal-category"
              className="select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="goal-target">
              <CalendarDays size={14} aria-hidden="true" /> Fecha objetivo{' '}
              <span className="field-optional">(opcional)</span>
            </label>
            <input
              id="goal-target"
              type="date"
              className="input"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <span className="field-label">Horizonte</span>
          <div className="horizon-grid" role="group" aria-label="Horizonte de la meta">
            {HORIZONS.map((h) => (
              <button
                key={h.value}
                type="button"
                className={`horizon-option ${horizon === h.value ? 'is-active' : ''}`}
                aria-pressed={horizon === h.value}
                onClick={() => setHorizon(h.value)}
              >
                <span className="horizon-name">{HORIZON_LABEL[h.value]}</span>
                <span className="horizon-hint">{h.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">Color</span>
          <ColorPicker colors={GOAL_COLORS} value={color} onChange={(c) => setColor(c as GoalColor)} labels={COLOR_LABELS} />
        </div>
      </form>
    </Modal>
  );
}
