import { addDays, diffDays, isoParts, isoWeekday, startOfWeek, daysInMonth } from './date';
import type { Recurrence } from './types';

const WEEKDAYS_LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const WEEKDAYS_SHORT = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
const WEEKDAYS_MINI = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function normalizeRecurrence(rec: Recurrence): Recurrence {
  const interval = Math.max(1, Math.round(rec.interval || 1));
  if (rec.kind === 'weekly') {
    const days = Array.from(new Set(rec.daysOfWeek?.filter((d) => d >= 1 && d <= 7) ?? [])).sort(
      (a, b) => a - b,
    );
    return {
      kind: 'weekly',
      interval,
      daysOfWeek: days.length ? days : [isoWeekday(rec.startDate)],
      startDate: rec.startDate,
    };
  }
  if (rec.kind === 'monthly') {
    const anchor = rec.monthDay ?? isoParts(rec.startDate).d;
    return {
      kind: 'monthly',
      interval,
      monthDay: Math.min(31, Math.max(1, Math.round(anchor))),
      startDate: rec.startDate,
    };
  }
  return { kind: 'daily', interval, startDate: rec.startDate };
}

/** Does the recurrence produce an occurrence on `date` (YYYY-MM-DD)? */
export function matchesRecurrence(input: Recurrence, date: string): boolean {
  const rec = normalizeRecurrence(input);
  if (date < rec.startDate) return false;
  const interval = rec.interval;

  if (rec.kind === 'daily') {
    return diffDays(rec.startDate, date) % interval === 0;
  }

  if (rec.kind === 'weekly') {
    const days = rec.daysOfWeek ?? [];
    if (!days.includes(isoWeekday(date))) return false;
    const weeks = Math.round(diffDays(startOfWeek(rec.startDate), startOfWeek(date)) / 7);
    return weeks >= 0 && weeks % interval === 0;
  }

  const start = isoParts(rec.startDate);
  const current = isoParts(date);
  const months = (current.y - start.y) * 12 + (current.m - start.m);
  if (months < 0 || months % interval !== 0) return false;
  const anchor = rec.monthDay ?? start.d;
  const target = Math.min(anchor, daysInMonth(current.y, current.m));
  return current.d === target;
}

/** First occurrence on or after `from`. Returns null if none within 5 years. */
export function nextOccurrence(input: Recurrence, from: string): string | null {
  const rec = normalizeRecurrence(input);
  let cursor = from > rec.startDate ? from : rec.startDate;
  for (let i = 0; i < 1900; i++) {
    if (matchesRecurrence(rec, cursor)) return cursor;
    cursor = addDays(cursor, 1);
  }
  return null;
}

function joinDays(days: number[], style: 'long' | 'short'): string {
  const names = days.map((d) => (style === 'long' ? WEEKDAYS_LONG[d - 1] : WEEKDAYS_SHORT[d - 1]));
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

/** Long, human description: "Cada semana los lunes y miércoles". */
export function describeRecurrence(input: Recurrence, style: 'long' | 'short' = 'long'): string {
  const rec = normalizeRecurrence(input);
  const n = rec.interval;

  if (rec.kind === 'daily') {
    if (style === 'short') return n === 1 ? 'Diario' : `Cada ${n} días`;
    return n === 1 ? 'Todos los días' : `Cada ${n} días`;
  }

  if (rec.kind === 'weekly') {
    const days = rec.daysOfWeek ?? [];
    const allWeek = days.length === 7;
    if (style === 'short') {
      if (allWeek && n === 1) return 'Diario';
      if (n === 1) return days.map((d) => WEEKDAYS_MINI[d - 1]).join(', ');
      return `Cada ${n} sem · ${days.map((d) => WEEKDAYS_MINI[d - 1]).join(', ')}`;
    }
    if (allWeek && n === 1) return 'Todos los días';
    if (n === 1) {
      return days.length === 1
        ? `Cada ${WEEKDAYS_LONG[days[0] - 1]}`
        : `Cada semana los ${joinDays(days, 'long')}`;
    }
    return days.length === 1
      ? `Cada ${n} semanas los ${WEEKDAYS_LONG[days[0] - 1]}`
      : `Cada ${n} semanas los ${joinDays(days, 'long')}`;
  }

  const anchor = rec.monthDay ?? isoParts(rec.startDate).d;
  if (style === 'short') {
    return n === 1 ? `Cada mes · día ${anchor}` : `Cada ${n} meses · día ${anchor}`;
  }
  return n === 1 ? `El día ${anchor} de cada mes` : `Cada ${n} meses el día ${anchor}`;
}

export const DAY_OPTIONS: { value: number; label: string; mini: string }[] = [
  { value: 1, label: 'Lunes', mini: 'L' },
  { value: 2, label: 'Martes', mini: 'M' },
  { value: 3, label: 'Miércoles', mini: 'X' },
  { value: 4, label: 'Jueves', mini: 'J' },
  { value: 5, label: 'Viernes', mini: 'V' },
  { value: 6, label: 'Sábado', mini: 'S' },
  { value: 7, label: 'Domingo', mini: 'D' },
];
