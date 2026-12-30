import { nowIso, todayIso } from './date';
import { reconcileState } from './goals';
import { ensureSeriesInstances } from './series';
import type { MomentumState, Settings } from './types';

export const STORAGE_KEY = 'momentum:v1';

export function defaultSettings(): Settings {
  return { name: '', theme: 'system' };
}

export function emptyState(): MomentumState {
  return {
    version: 1,
    tasks: [],
    habits: [],
    goals: [],
    series: [],
    settings: defaultSettings(),
    seeded: false,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Validates and fills defaults for imported or persisted data. Throws on invalid input. */
export function normalizeState(raw: unknown): MomentumState {
  if (!isObject(raw)) throw new Error('El archivo no contiene una copia válida de Momentum.');
  if (raw.version !== 1) throw new Error('La versión de la copia no es compatible con esta app.');
  if (!Array.isArray(raw.tasks) || !Array.isArray(raw.habits) || !Array.isArray(raw.goals) || !Array.isArray(raw.series)) {
    throw new Error('La copia está incompleta o dañada.');
  }
  const base = emptyState();
  const settingsRaw = isObject(raw.settings) ? raw.settings : {};
  const theme = settingsRaw.theme === 'light' || settingsRaw.theme === 'dark' || settingsRaw.theme === 'system' ? settingsRaw.theme : 'system';
  const settings: Settings = {
    name: typeof settingsRaw.name === 'string' ? settingsRaw.name.slice(0, 40) : '',
    theme,
  };
  const state: MomentumState = {
    version: 1,
    tasks: raw.tasks as MomentumState['tasks'],
    habits: raw.habits as MomentumState['habits'],
    goals: raw.goals as MomentumState['goals'],
    series: raw.series as MomentumState['series'],
    settings,
    seeded: Boolean(raw.seeded),
  };
  // Basic shape checks per record.
  for (const t of state.tasks) {
    if (!isObject(t) || typeof t.id !== 'string' || typeof t.title !== 'string') {
      throw new Error('Hay tareas con un formato no válido en la copia.');
    }
  }
  for (const g of state.goals) {
    if (!isObject(g) || typeof g.id !== 'string' || typeof g.title !== 'string' || !Array.isArray(g.milestones)) {
      throw new Error('Hay metas con un formato no válido en la copia.');
    }
  }
  for (const h of state.habits) {
    if (!isObject(h) || typeof h.id !== 'string' || typeof h.name !== 'string' || !isObject(h.completions)) {
      throw new Error('Hay hábitos con un formato no válido en la copia.');
    }
  }
  for (const s of state.series) {
    if (!isObject(s) || typeof s.id !== 'string' || typeof s.title !== 'string' || !isObject(s.recurrence)) {
      throw new Error('Hay tareas recurrentes con un formato no válido en la copia.');
    }
  }
  return reconcileState(ensureSeriesInstances(state, todayIso(), nowIso()), nowIso());
}

export function loadState(): MomentumState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isObject(parsed) || parsed.version !== 1) return null;
    if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.habits) || !Array.isArray(parsed.goals) || !Array.isArray(parsed.series)) {
      return null;
    }
    const settingsRaw = isObject(parsed.settings) ? parsed.settings : {};
    return {
      version: 1,
      tasks: parsed.tasks as MomentumState['tasks'],
      habits: parsed.habits as MomentumState['habits'],
      goals: parsed.goals as MomentumState['goals'],
      series: parsed.series as MomentumState['series'],
      settings: {
        name: typeof settingsRaw.name === 'string' ? settingsRaw.name : '',
        theme: settingsRaw.theme === 'light' || settingsRaw.theme === 'dark' ? settingsRaw.theme : 'system',
      },
      seeded: Boolean(parsed.seeded),
    };
  } catch {
    return null;
  }
}

export function saveState(state: MomentumState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be full or unavailable (private mode); the app still works in memory.
  }
}

export function clearStoredState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function serializeState(state: MomentumState): string {
  return JSON.stringify(
    {
      app: 'momentum',
      exportedAt: nowIso(),
      ...state,
      version: 1,
    },
    null,
    2,
  );
}
