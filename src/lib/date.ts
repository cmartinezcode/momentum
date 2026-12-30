const DAY_MS = 86_400_000;

export function uid(prefix = 'id'): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${random}`;
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Local date -> YYYY-MM-DD. */
export function dateToIso(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayIso(): string {
  return dateToIso(new Date());
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function isoParts(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return { y, m, d };
}

/** Local midnight of a calendar day. */
export function isoToDate(iso: string): Date {
  const { y, m, d } = isoParts(iso);
  return new Date(y, m - 1, d);
}

export function isoToUtcMs(iso: string): number {
  const { y, m, d } = isoParts(iso);
  return Date.UTC(y, m - 1, d);
}

export function utcMsToIso(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function addDays(iso: string, n: number): string {
  return utcMsToIso(isoToUtcMs(iso) + n * DAY_MS);
}

/** Whole days from `from` to `to` (positive if `to` is later). */
export function diffDays(from: string, to: string): number {
  return Math.round((isoToUtcMs(to) - isoToUtcMs(from)) / DAY_MS);
}

export function minIso(a: string, b: string): string {
  return a <= b ? a : b;
}

export function maxIso(a: string, b: string): string {
  return a >= b ? a : b;
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

/** ISO weekday: 1 = lunes … 7 = domingo. */
export function isoWeekday(iso: string): number {
  const day = new Date(isoToUtcMs(iso)).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Monday of the week containing `iso`. */
export function startOfWeek(iso: string): string {
  return addDays(iso, -(isoWeekday(iso) - 1));
}

export function startOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

export function endOfMonth(iso: string): string {
  const { y, m } = isoParts(iso);
  return `${iso.slice(0, 7)}-${pad2(daysInMonth(y, m))}`;
}

export function addMonths(iso: string, n: number): string {
  const { y, m, d } = isoParts(iso);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const nd = Math.min(d, daysInMonth(ny, nm));
  return `${ny}-${pad2(nm)}-${pad2(nd)}`;
}

export function weekDays(iso: string): string[] {
  const monday = startOfWeek(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** 6-week grid (42 days) starting on Monday, covering the month of `iso`. */
export function monthGrid(iso: string): string[] {
  const first = startOfMonth(iso);
  const last = endOfMonth(iso);
  const gridStart = startOfWeek(first);
  const lastWeekStart = startOfWeek(last);
  const weeks = Math.round(diffDays(gridStart, lastWeekStart) / 7) + 1;
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
}

const WEEKDAYS_LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const WEEKDAYS_SHORT = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
const WEEKDAYS_MINI = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function weekdayName(iso: string, style: 'long' | 'short' = 'long'): string {
  const idx = isoWeekday(iso) - 1;
  return style === 'long' ? WEEKDAYS_LONG[idx] : WEEKDAYS_SHORT[idx];
}

export function weekdayMini(iso: string): string {
  return WEEKDAYS_MINI[isoWeekday(iso) - 1];
}

export const WEEKDAY_SHORT = WEEKDAYS_SHORT;
export const WEEKDAY_MINI = WEEKDAYS_MINI;
export const MONTH_NAMES = MONTHS;

/** "Martes, 29 de diciembre" (adds the year when it is not the current one). */
export function formatLongDate(iso: string, referenceToday = todayIso()): string {
  const { y, m, d } = isoParts(iso);
  const base = `${weekdayName(iso, 'long')}, ${d} de ${MONTHS[m - 1]}`;
  const suffix = y !== isoParts(referenceToday).y ? ` de ${y}` : '';
  return capitalize(base + suffix);
}

/** "29 dic" or "29 dic 2027". */
export function formatShortDate(iso: string, referenceToday = todayIso()): string {
  const { y, m, d } = isoParts(iso);
  const month = MONTHS[m - 1].slice(0, 3);
  const suffix = y !== isoParts(referenceToday).y ? ` ${y}` : '';
  return `${d} ${month}${suffix}`;
}

/** "Hoy", "Mañana", "Ayer", "Vie 18", "18 ene". */
export function formatBadgeDate(iso: string, today = todayIso()): string {
  const delta = diffDays(today, iso);
  if (delta === 0) return 'Hoy';
  if (delta === 1) return 'Mañana';
  if (delta === -1) return 'Ayer';
  if (delta > 1 && delta < 7) return `${capitalize(weekdayName(iso, 'short'))} ${isoParts(iso).d}`;
  return formatShortDate(iso, today);
}

/** "Martes, 29 de diciembre" without weekday for compact contexts. */
export function formatDayMonth(iso: string, referenceToday = todayIso()): string {
  const { y, m, d } = isoParts(iso);
  const suffix = y !== isoParts(referenceToday).y ? ` de ${y}` : '';
  return `${d} de ${MONTHS[m - 1]}${suffix}`;
}

export function monthTitle(iso: string): string {
  const { y, m } = isoParts(iso);
  return capitalize(`${MONTHS[m - 1]} ${y}`);
}

/** Format an ISO datetime for a history row: "Hoy · 14:20", "Ayer · 09:10", "12 dic". */
export function formatEventDate(isoDateTime: string, today = todayIso()): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return '';
  const day = dateToIso(date);
  const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  const delta = diffDays(today, day);
  if (delta === 0) return `Hoy · ${time}`;
  if (delta === -1) return `Ayer · ${time}`;
  if (delta > -7 && delta < 0) return `${capitalize(weekdayName(day, 'short'))} · ${time}`;
  return formatShortDate(day, today);
}

export function greetingFor(date = new Date()): string {
  const h = date.getHours();
  if (h < 6) return 'Buenas noches';
  if (h < 12) return 'Buenos días';
  if (h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

/** ISO datetime for a local day + "HH:mm". */
export function atTime(isoDay: string, time = '09:00'): Date {
  const { y, m, d } = isoParts(isoDay);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0);
}

export function formatClock(date = new Date()): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}
