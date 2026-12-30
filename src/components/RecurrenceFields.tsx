import { isoParts, isoWeekday, weekdayName } from '../lib/date';
import { DAY_OPTIONS, normalizeRecurrence } from '../lib/recurrence';
import type { Recurrence } from '../lib/types';

export type RecurrencePreset = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'custom';
export type CustomUnit = 'day' | 'week' | 'month';

export interface RecurrenceUIState {
  preset: RecurrencePreset;
  days: number[];
  monthDay: number;
  customN: number;
  customUnit: CustomUnit;
}

export function defaultRecurrenceUI(startDate: string, preset: RecurrencePreset = 'none'): RecurrenceUIState {
  return {
    preset,
    days: [isoWeekday(startDate)],
    monthDay: isoParts(startDate).d,
    customN: 1,
    customUnit: 'week',
  };
}

export function recurrenceToUI(rec: Recurrence | null | undefined, startDate: string): RecurrenceUIState {
  const base = defaultRecurrenceUI(startDate);
  if (!rec) return base;
  const norm = normalizeRecurrence(rec);
  const days = norm.daysOfWeek?.length ? norm.daysOfWeek : [isoWeekday(norm.startDate)];
  const startDay = isoParts(norm.startDate).d;
  if (norm.kind === 'daily') {
    if (norm.interval <= 1) return { ...base, preset: 'daily' };
    return { ...base, preset: 'custom', customN: norm.interval, customUnit: 'day' };
  }
  if (norm.kind === 'weekly') {
    if (norm.interval <= 1) {
      if (days.length === 7) return { ...base, preset: 'daily' };
      if (days.length === 1 && days[0] === isoWeekday(norm.startDate)) {
        return { ...base, preset: 'weekly', days };
      }
      return { ...base, preset: 'weekdays', days };
    }
    return { ...base, preset: 'custom', customN: norm.interval, customUnit: 'week', days };
  }
  const monthDay = norm.monthDay ?? startDay;
  if (norm.interval <= 1) return { ...base, preset: 'monthly', monthDay };
  return { ...base, preset: 'custom', customN: norm.interval, customUnit: 'month', monthDay };
}

export function uiToRecurrence(ui: RecurrenceUIState, startDate: string): Recurrence | null {
  const n = Math.max(1, Math.min(99, Math.round(ui.customN || 1)));
  switch (ui.preset) {
    case 'none':
      return null;
    case 'daily':
      return { kind: 'daily', interval: 1, startDate };
    case 'weekly':
      return { kind: 'weekly', interval: 1, daysOfWeek: [isoWeekday(startDate)], startDate };
    case 'weekdays':
      return {
        kind: 'weekly',
        interval: 1,
        daysOfWeek: ui.days.length ? [...ui.days].sort((a, b) => a - b) : [isoWeekday(startDate)],
        startDate,
      };
    case 'monthly':
      return { kind: 'monthly', interval: 1, monthDay: ui.monthDay, startDate };
    case 'custom':
      if (ui.customUnit === 'day') return { kind: 'daily', interval: n, startDate };
      if (ui.customUnit === 'week') {
        return {
          kind: 'weekly',
          interval: n,
          daysOfWeek: ui.days.length ? [...ui.days].sort((a, b) => a - b) : [isoWeekday(startDate)],
          startDate,
        };
      }
      return { kind: 'monthly', interval: n, monthDay: ui.monthDay, startDate };
    default:
      return null;
  }
}

interface RecurrenceFieldsProps {
  value: RecurrenceUIState;
  onChange: (next: RecurrenceUIState) => void;
  startDate: string;
  allowNone?: boolean;
  showWeekly?: boolean;
  idPrefix: string;
}

export default function RecurrenceFields({
  value,
  onChange,
  startDate,
  allowNone = false,
  showWeekly = true,
  idPrefix,
}: RecurrenceFieldsProps) {
  const selectId = `${idPrefix}-recurrence`;
  const startWeekday = isoWeekday(startDate);
  const startDay = isoParts(startDate).d;

  const update = (patch: Partial<RecurrenceUIState>) => onChange({ ...value, ...patch });

  const toggleDay = (day: number) => {
    const exists = value.days.includes(day);
    update({ days: exists ? value.days.filter((d) => d !== day) : [...value.days, day].sort((a, b) => a - b) });
  };

  const handlePreset = (preset: RecurrencePreset) => {
    const next: RecurrenceUIState = { ...value, preset };
    if (preset === 'weekdays' || (preset === 'custom' && value.customUnit === 'week')) {
      if (value.days.length === 0) next.days = [startWeekday];
    }
    if (preset === 'monthly' || (preset === 'custom' && value.customUnit === 'month')) {
      next.monthDay = startDay;
    }
    onChange(next);
  };

  const dayChips = (
    <div className="day-picker" role="group" aria-label="Días de la semana">
      {DAY_OPTIONS.map((day) => {
        const active = value.days.includes(day.value);
        return (
          <button
            key={day.value}
            type="button"
            className={`day-chip ${active ? 'is-active' : ''}`}
            aria-pressed={active}
            aria-label={day.label}
            onClick={() => toggleDay(day.value)}
          >
            {day.mini}
          </button>
        );
      })}
    </div>
  );

  const monthDaySelect = (
    <label className="inline-field">
      <span>El día</span>
      <select
        className="select select-compact"
        value={value.monthDay}
        onChange={(event) => update({ monthDay: Number(event.target.value) })}
        aria-label="Día del mes"
      >
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
      <span>de cada mes</span>
    </label>
  );

  return (
    <div className="field recurrence-fields">
      <label className="field-label" htmlFor={selectId}>
        Repetición
      </label>
      <select
        id={selectId}
        className="select"
        value={value.preset}
        onChange={(event) => handlePreset(event.target.value as RecurrencePreset)}
      >
        {allowNone && <option value="none">No se repite</option>}
        <option value="daily">Todos los días</option>
        {showWeekly && <option value="weekly">Cada semana</option>}
        <option value="weekdays">Días específicos de la semana</option>
        <option value="monthly">Cada mes</option>
        <option value="custom">Personalizada</option>
      </select>

      {value.preset === 'weekly' && (
        <p className="field-hint">Cada semana los {weekdayName(startDate, 'long')}.</p>
      )}
      {value.preset === 'weekdays' && (
        <div className="rec-extra">
          {dayChips}
          <p className="field-hint">Se repetirá los días seleccionados.</p>
        </div>
      )}
      {value.preset === 'monthly' && (
        <div className="rec-extra">
          {monthDaySelect}
          {value.monthDay > 28 && (
            <p className="field-hint">En meses más cortos se usará el último día disponible.</p>
          )}
        </div>
      )}
      {value.preset === 'custom' && (
        <div className="rec-extra">
          <div className="every-row">
            <span>Cada</span>
            <input
              type="number"
              className="input input-compact every-input"
              min={1}
              max={99}
              value={value.customN}
              onChange={(event) => update({ customN: Math.max(1, Math.min(99, Number(event.target.value) || 1)) })}
              aria-label="Número de repeticiones"
            />
            <select
              className="select select-compact"
              value={value.customUnit}
              onChange={(event) => update({ customUnit: event.target.value as CustomUnit })}
              aria-label="Unidad de repetición"
            >
              <option value="day">{value.customN === 1 ? 'día' : 'días'}</option>
              <option value="week">{value.customN === 1 ? 'semana' : 'semanas'}</option>
              <option value="month">{value.customN === 1 ? 'mes' : 'meses'}</option>
            </select>
          </div>
          {value.customUnit === 'week' && dayChips}
          {value.customUnit === 'month' && monthDaySelect}
        </div>
      )}
    </div>
  );
}
