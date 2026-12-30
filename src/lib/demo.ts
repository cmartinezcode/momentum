import {
  addDays,
  addMonths,
  atTime,
  isoWeekday,
  nowIso,
  pad2,
  startOfMonth,
  startOfWeek,
  todayIso,
  uid,
} from './date';
import { reconcileState } from './goals';
import { matchesRecurrence } from './recurrence';
import { ensureSeriesInstances, seriesToTask } from './series';
import type { Goal, Habit, MomentumState, Priority, Subtask, Task, TaskSeries } from './types';

function subtasks(items: [string, boolean][]): Subtask[] {
  return items.map(([title, done]) => ({ id: uid('st'), title, done }));
}

/**
 * Demo workspace generated relative to "today" so the dashboard always looks
 * alive on first launch. Includes history so stats have something to show.
 */
export function createDemoState(today = todayIso(), now = nowIso()): MomentumState {
  const day = (n: number) => addDays(today, n);
  const stamp = (n: number, h: number, m = 0) => atTime(day(n), `${pad2(h)}:${pad2(m)}`).toISOString();

  // ───────────────────────────── Goals ─────────────────────────────
  const goals: Goal[] = [
    {
      id: 'goal-ux',
      title: 'Terminar curso de UX',
      description: 'Completar el programa de diseño de producto y presentar el proyecto final con un caso real.',
      category: 'Profesional',
      horizon: 'mediano',
      color: 'violet',
      targetDate: day(38),
      status: 'active',
      milestones: [
        { id: 'ux-m1', title: 'Completar módulo de investigación', done: true, completedAt: stamp(-9, 18, 0) },
        { id: 'ux-m2', title: 'Diseñar prototipo en Figma', done: false, completedAt: null },
        { id: 'ux-m3', title: 'Probar con 5 usuarios', done: true, completedAt: stamp(-2, 12, 30) },
        { id: 'ux-m4', title: 'Presentar proyecto final', done: false, completedAt: null },
      ],
      history: [
        { id: 'ux-h1', date: stamp(-30, 10, 0), text: 'Meta creada: Terminar curso de UX', kind: 'created' },
        { id: 'ux-h2', date: stamp(-9, 18, 0), text: 'Hito completado: Completar módulo de investigación', kind: 'milestone' },
        { id: 'ux-h3', date: stamp(-5, 17, 20), text: 'Definí el flujo de reserva para el prototipo. Próximo paso: wireframes.', kind: 'note' },
        { id: 'ux-h4', date: stamp(-2, 12, 30), text: 'Hito completado: Probar con 5 usuarios', kind: 'milestone' },
      ],
      createdAt: stamp(-30, 10, 0),
      completedAt: null,
    },
    {
      id: 'goal-trip',
      title: 'Ahorrar para un viaje',
      description: 'Un mes recorriendo el norte: presupuesto cerrado, alojamiento reservado y cero deudas.',
      category: 'Personal',
      horizon: 'largo',
      color: 'green',
      targetDate: day(120),
      status: 'active',
      milestones: [
        { id: 'trip-m1', title: 'Definir presupuesto del viaje', done: true, completedAt: stamp(-20, 19, 0) },
        { id: 'trip-m2', title: 'Abrir cuenta de ahorro', done: true, completedAt: stamp(-14, 11, 0) },
        { id: 'trip-m3', title: 'Ahorrar 1.200 €', done: false, completedAt: null },
        { id: 'trip-m4', title: 'Reservar alojamiento', done: false, completedAt: null },
        { id: 'trip-m5', title: 'Comprar los vuelos', done: false, completedAt: null },
      ],
      history: [
        { id: 'trip-h1', date: stamp(-22, 18, 30), text: 'Meta creada: Ahorrar para un viaje', kind: 'created' },
        { id: 'trip-h2', date: stamp(-20, 19, 0), text: 'Hito completado: Definir presupuesto del viaje', kind: 'milestone' },
        { id: 'trip-h3', date: stamp(-14, 11, 0), text: 'Hito completado: Abrir cuenta de ahorro', kind: 'milestone' },
        { id: 'trip-h4', date: stamp(-3, 20, 15), text: 'Ya tenemos 480 € ahorrados. Voy a automatizar una transferencia cada mes.', kind: 'note' },
      ],
      createdAt: stamp(-22, 18, 30),
      completedAt: null,
    },
    {
      id: 'goal-desk',
      title: 'Montar mi rincón de trabajo',
      description: 'Un espacio cómodo y despejado para trabajar desde casa sin dolores de espalda.',
      category: 'Personal',
      horizon: 'corto',
      color: 'amber',
      targetDate: day(-5),
      status: 'done',
      milestones: [
        { id: 'desk-m1', title: 'Elegir escritorio y silla', done: true, completedAt: stamp(-18, 13, 0) },
        { id: 'desk-m2', title: 'Organizar cables y enchufes', done: true, completedAt: stamp(-14, 17, 30) },
        { id: 'desk-m3', title: 'Añadir luz cálida y plantas', done: true, completedAt: stamp(-7, 12, 0) },
      ],
      history: [
        { id: 'desk-h1', date: stamp(-25, 9, 30), text: 'Meta creada: Montar mi rincón de trabajo', kind: 'created' },
        { id: 'desk-h2', date: stamp(-18, 13, 0), text: 'Hito completado: Elegir escritorio y silla', kind: 'milestone' },
        { id: 'desk-h3', date: stamp(-14, 17, 30), text: 'Hito completado: Organizar cables y enchufes', kind: 'milestone' },
        { id: 'desk-h4', date: stamp(-10, 18, 0), text: 'Ya casi está: solo falta la lámpara y una planta.', kind: 'note' },
        { id: 'desk-h5', date: stamp(-7, 12, 0), text: 'Hito completado: Añadir luz cálida y plantas', kind: 'milestone' },
        { id: 'desk-h6', date: stamp(-6, 19, 0), text: '¡Meta completada! Montar mi rincón de trabajo', kind: 'completed' },
      ],
      createdAt: stamp(-25, 9, 30),
      completedAt: stamp(-6, 19, 0),
    },
  ];

  // ───────────────────────────── Habits ─────────────────────────────
  const dailySeed = (startDate: string, missed: (i: number) => boolean, todayTime?: [number, number]) => {
    const completions: Record<string, string> = {};
    let i = 0;
    let cursor = startDate;
    while (cursor < today) {
      if (!missed(i)) completions[cursor] = atTime(cursor, '21:15').toISOString();
      i++;
      cursor = addDays(cursor, 1);
    }
    if (todayTime) completions[today] = atTime(today, `${pad2(todayTime[0])}:${pad2(todayTime[1])}`).toISOString();
    return completions;
  };

  const readStart = day(-27);
  const journalStart = day(-27);
  const waterStart = day(-20);
  const moveStart = addDays(startOfWeek(today), -21);
  const subsStart = addMonths(startOfMonth(today), -3);

  const moveCompletions: Record<string, string> = {};
  {
    let idx = 0;
    let cursor = moveStart;
    while (cursor < today) {
      if (matchesRecurrence({ kind: 'weekly', interval: 1, daysOfWeek: [1, 3, 5], startDate: moveStart }, cursor)) {
        if (idx % 4 !== 2) moveCompletions[cursor] = atTime(cursor, '07:30').toISOString();
        idx++;
      }
      cursor = addDays(cursor, 1);
    }
  }

  const subsCompletions: Record<string, string> = {};
  {
    const rec = { kind: 'monthly' as const, interval: 1, monthDay: 1, startDate: subsStart };
    let cursor = subsStart;
    for (let guard = 0; guard < 200 && cursor < today; guard++) {
      if (matchesRecurrence(rec, cursor)) {
        subsCompletions[cursor] = atTime(cursor, '10:00').toISOString();
      }
      cursor = addDays(cursor, 1);
    }
  }

  const habits: Habit[] = [
    {
      id: 'habit-read',
      name: 'Leer 20 minutos',
      note: 'Antes de dormir, sin pantallas.',
      color: 'green',
      recurrence: { kind: 'daily', interval: 1, startDate: readStart },
      completions: dailySeed(readStart, (i) => i % 7 === 3, [7, 40]),
      createdAt: stamp(-28, 7, 0),
    },
    {
      id: 'habit-move',
      name: 'Mover el cuerpo',
      note: '30 minutos de movimiento, sin excusas.',
      color: 'violet',
      recurrence: { kind: 'weekly', interval: 1, daysOfWeek: [1, 3, 5], startDate: moveStart },
      completions: moveCompletions,
      createdAt: atTime(moveStart, '06:30').toISOString(),
    },
    {
      id: 'habit-journal',
      name: 'Escribir en el diario',
      note: 'Tres líneas sobre cómo fue el día.',
      color: 'amber',
      recurrence: { kind: 'daily', interval: 1, startDate: journalStart },
      completions: dailySeed(journalStart, (i) => i % 5 === 1 || i % 9 === 6),
      createdAt: stamp(-27, 21, 30),
    },
    {
      id: 'habit-water',
      name: 'Beber 2 litros de agua',
      note: 'Una botella junto al escritorio.',
      color: 'blue',
      recurrence: { kind: 'daily', interval: 1, startDate: waterStart },
      completions: dailySeed(waterStart, (i) => i % 6 === 2),
      createdAt: stamp(-20, 8, 0),
    },
    {
      id: 'habit-subs',
      name: 'Revisar suscripciones',
      note: 'Cancelar lo que ya no uso y ajustar el presupuesto.',
      color: 'rose',
      recurrence: { kind: 'monthly', interval: 1, monthDay: 1, startDate: subsStart },
      completions: subsCompletions,
      createdAt: atTime(subsStart, '09:00').toISOString(),
    },
  ];

  // ─────────────────────── Recurring task series ───────────────────────
  const series: TaskSeries[] = [
    {
      id: 'ser-weekly-review',
      title: 'Revisión semanal',
      notes: 'Revisar la semana y elegir las tres prioridades de los próximos días.',
      priority: 'media',
      category: 'Trabajo',
      tags: ['planificación'],
      subtasks: [
        { id: 'rev-s1', title: 'Revisar pendientes de la semana' },
        { id: 'rev-s2', title: 'Elegir las tres prioridades' },
      ],
      goalId: null,
      milestoneId: null,
      dueTime: '09:00',
      reminderMin: null,
      recurrence: { kind: 'weekly', interval: 1, daysOfWeek: [5], startDate: day(-35) },
      active: true,
      skippedDates: [],
      createdAt: stamp(-35, 8, 0),
    },
    {
      id: 'ser-meal-plan',
      title: 'Planificar comidas',
      notes: 'Elegir el menú de la semana y actualizar la lista de la compra.',
      priority: 'baja',
      category: 'Personal',
      tags: ['casa'],
      subtasks: [
        { id: 'meal-s1', title: 'Elegir menú de la semana' },
        { id: 'meal-s2', title: 'Actualizar lista de la compra' },
      ],
      goalId: null,
      milestoneId: null,
      dueTime: '18:00',
      reminderMin: null,
      recurrence: { kind: 'weekly', interval: 1, daysOfWeek: [1], startDate: day(-35) },
      active: true,
      skippedDates: [],
      createdAt: stamp(-35, 17, 0),
    },
    {
      id: 'ser-subscriptions',
      title: 'Pagar suscripciones',
      notes: 'Revisar suscripciones activas antes de confirmar los pagos.',
      priority: 'media',
      category: 'Finanzas',
      tags: ['finanzas'],
      subtasks: [],
      goalId: null,
      milestoneId: null,
      dueTime: '10:00',
      reminderMin: null,
      recurrence: { kind: 'monthly', interval: 1, monthDay: 5, startDate: subsStart },
      active: true,
      skippedDates: [],
      createdAt: atTime(subsStart, '09:00').toISOString(),
    },
  ];

  const seriesPast: Task[] = [];
  for (const s of series) {
    let cursor = s.recurrence.startDate;
    let guard = 0;
    while (cursor < today && guard < 400) {
      if (matchesRecurrence(s.recurrence, cursor)) {
        const [hh, mm] = (s.dueTime ?? '09:30').split(':').map(Number);
        const completed = atTime(cursor, `${pad2(hh)}:${pad2(mm)}`);
        completed.setMinutes(completed.getMinutes() + 25 + (guard % 3) * 10);
        seriesPast.push(
          seriesToTask(s, cursor, {
            done: true,
            completedAt: completed.toISOString(),
            createdAt: atTime(cursor, '07:50').toISOString(),
            now: completed.toISOString(),
          }),
        );
      }
      guard++;
      cursor = addDays(cursor, 1);
    }
  }

  // ───────────────────────────── Tasks ─────────────────────────────
  const priority = (p: Priority): Priority => p;
  const baseTask = (t: Partial<Task> & { id: string; title: string; createdAt: string }): Task => ({
    notes: '',
    priority: 'media',
    category: 'Personal',
    tags: [],
    subtasks: [],
    goalId: null,
    milestoneId: null,
    dueDate: null,
    dueTime: null,
    reminderMin: null,
    reminderFiredAt: null,
    status: 'todo',
    completedAt: null,
    updatedAt: t.createdAt,
    postponedCount: 0,
    seriesId: null,
    occurrenceDate: null,
    ...t,
  });

  const todayTasks: Task[] = [
    baseTask({
      id: 'task-priorities',
      title: 'Definir prioridades de la semana',
      notes: 'Elegir como máximo tres focos. El resto puede esperar.',
      priority: priority('alta'),
      category: 'Trabajo',
      tags: ['planificación'],
      dueDate: today,
      dueTime: '09:00',
      subtasks: subtasks([
        ['Revisar la agenda de la semana', true],
        ['Elegir las tres prioridades', false],
        ['Avisar al equipo', false],
      ]),
      createdAt: stamp(-1, 18, 0),
    }),
    baseTask({
      id: 'task-proposal',
      title: 'Revisar propuesta de proyecto',
      notes: 'Revisar el alcance y dejar comentarios antes de la reunión del jueves.',
      priority: priority('media'),
      category: 'Trabajo',
      tags: ['ux'],
      goalId: 'goal-ux',
      milestoneId: 'ux-m2',
      dueDate: today,
      dueTime: '11:30',
      createdAt: stamp(-2, 9, 0),
    }),
    baseTask({
      id: 'task-groceries',
      title: 'Preparar la lista de la compra',
      notes: 'Mirar primero lo que ya tenemos en casa.',
      priority: priority('baja'),
      category: 'Personal',
      tags: ['casa'],
      dueDate: today,
      dueTime: '18:00',
      subtasks: subtasks([
        ['Revisar la nevera', true],
        ['Fruta y verdura', false],
        ['Proteína y lácteos', false],
        ['Limpieza', false],
      ]),
      createdAt: stamp(-1, 19, 0),
    }),
    baseTask({
      id: 'task-notes',
      title: 'Ordenar notas de ayer',
      priority: priority('baja'),
      category: 'Personal',
      dueDate: today,
      dueTime: '08:30',
      status: 'done',
      completedAt: stamp(0, 8, 35),
      createdAt: stamp(-1, 20, 10),
      updatedAt: stamp(0, 8, 35),
    }),
  ];

  const nextSunday = day(isoWeekday(today) === 7 ? 7 : 7 - isoWeekday(today));

  const upcoming: Task[] = [
    baseTask({
      id: 'task-call',
      title: 'Llamar al gestor para revisar el contrato',
      notes: 'Tener a mano la última factura y el contrato firmado.',
      priority: priority('media'),
      category: 'Trabajo',
      tags: ['llamadas'],
      dueDate: day(1),
      dueTime: '10:00',
      reminderMin: 10,
      createdAt: stamp(0, 9, 15),
    }),
    baseTask({
      id: 'task-save',
      title: 'Aportar 100 € al ahorro',
      priority: priority('media'),
      category: 'Finanzas',
      tags: ['ahorro'],
      goalId: 'goal-trip',
      milestoneId: 'trip-m3',
      dueDate: day(2),
      dueTime: '09:00',
      createdAt: stamp(-1, 10, 0),
    }),
    baseTask({
      id: 'task-prototype',
      title: 'Enviar borrador del prototipo',
      notes: 'Compartir el enlace de Figma con el equipo antes de la revisión.',
      priority: priority('alta'),
      category: 'Trabajo',
      tags: ['ux'],
      goalId: 'goal-ux',
      milestoneId: 'ux-m4',
      dueDate: day(3),
      dueTime: '12:00',
      subtasks: subtasks([
        ['Revisar el flujo principal', false],
        ['Exportar el enlace de Figma', false],
        ['Enviar por correo al equipo', false],
      ]),
      createdAt: stamp(0, 9, 30),
    }),
    baseTask({
      id: 'task-dentist',
      title: 'Cita con el dentista',
      priority: priority('media'),
      category: 'Salud',
      tags: ['salud'],
      dueDate: day(5),
      dueTime: '16:30',
      createdAt: stamp(-3, 12, 0),
    }),
    baseTask({
      id: 'task-lodging',
      title: 'Reservar alojamiento del viaje',
      notes: 'Comparar opciones cerca del centro y con cancelación gratuita.',
      priority: priority('media'),
      category: 'Personal',
      tags: ['viaje'],
      goalId: 'goal-trip',
      milestoneId: 'trip-m4',
      dueDate: day(9),
      dueTime: '19:00',
      createdAt: stamp(-2, 17, 0),
    }),
    baseTask({
      id: 'task-walk',
      title: 'Caminata larga de domingo',
      priority: priority('baja'),
      category: 'Salud',
      tags: ['aire libre'],
      dueDate: nextSunday,
      dueTime: '10:00',
      createdAt: stamp(-1, 11, 0),
    }),
  ];

  const inbox: Task[] = [
    baseTask({
      id: 'task-a11y',
      title: 'Investigar herramientas de accesibilidad',
      notes: 'Buscar plugins de contraste y lectores de pantalla para el prototipo.',
      priority: priority('media'),
      category: 'Estudio',
      tags: ['ux', 'investigación'],
      dueDate: null,
      createdAt: stamp(0, 8, 10),
    }),
    baseTask({
      id: 'task-gifts',
      title: 'Ideas para regalos de fin de año',
      notes: 'Preguntar a mamá qué necesita para la cocina.',
      priority: priority('baja'),
      category: 'Personal',
      tags: [],
      dueDate: null,
      createdAt: stamp(-1, 21, 15),
    }),
  ];

  const historySeed: Array<{
    id: string;
    title: string;
    offset: number;
    dueTime: string;
    done: [number, number];
    priority: Priority;
    category: string;
    tags?: string[];
    goalId?: string;
    milestoneId?: string;
    notes?: string;
  }> = [
    {
      id: 'hist-wireframes',
      title: 'Wireframes del flujo de reserva',
      offset: -1,
      dueTime: '16:00',
      done: [17, 20],
      priority: 'alta',
      category: 'Trabajo',
      tags: ['ux'],
      goalId: 'goal-ux',
      milestoneId: 'ux-m2',
    },
    { id: 'hist-interviews', title: 'Preparar entrevistas con usuarios', offset: -2, dueTime: '11:00', done: [12, 10], priority: 'alta', category: 'Trabajo', tags: ['ux'] },
    { id: 'hist-walk30', title: 'Caminata de 30 minutos', offset: -3, dueTime: '08:00', done: [8, 45], priority: 'baja', category: 'Salud' },
    { id: 'hist-light', title: 'Pagar la factura de la luz', offset: -4, dueTime: '10:00', done: [10, 20], priority: 'media', category: 'Finanzas', tags: ['hogar'] },
    { id: 'hist-board', title: 'Actualizar el tablero del proyecto', offset: -5, dueTime: '15:00', done: [15, 40], priority: 'media', category: 'Trabajo' },
    { id: 'hist-chapter4', title: 'Leer capítulo 4 del curso', offset: -6, dueTime: '20:00', done: [21, 5], priority: 'media', category: 'Estudio', tags: ['ux'] },
    { id: 'hist-feedback', title: 'Grabar sesión de feedback', offset: -8, dueTime: '12:00', done: [12, 50], priority: 'alta', category: 'Trabajo', tags: ['ux'] },
    { id: 'hist-medical', title: 'Reservar revisión médica', offset: -9, dueTime: '09:30', done: [9, 45], priority: 'media', category: 'Salud' },
    { id: 'hist-files', title: 'Organizar archivos del escritorio', offset: -10, dueTime: '17:00', done: [17, 25], priority: 'baja', category: 'Personal' },
    { id: 'hist-transfer', title: 'Transferir 50 € al ahorro', offset: -12, dueTime: '09:00', done: [9, 10], priority: 'media', category: 'Finanzas', tags: ['ahorro'] },
    { id: 'hist-visual', title: 'Preparar propuesta visual', offset: -13, dueTime: '11:30', done: [13, 5], priority: 'alta', category: 'Trabajo' },
    { id: 'hist-email', title: 'Revisar correos importantes', offset: -16, dueTime: '08:45', done: [9, 5], priority: 'media', category: 'Trabajo' },
    { id: 'hist-groceries', title: 'Comprar ingredientes de la semana', offset: -17, dueTime: '18:00', done: [18, 35], priority: 'baja', category: 'Personal' },
    { id: 'hist-plan', title: 'Planificar los objetivos del mes', offset: -19, dueTime: '10:00', done: [10, 50], priority: 'media', category: 'Personal' },
    { id: 'hist-chapter3', title: 'Leer capítulo 3 del curso', offset: -20, dueTime: '20:00', done: [20, 40], priority: 'media', category: 'Estudio' },
    { id: 'hist-backup', title: 'Configurar copia de seguridad', offset: -21, dueTime: '16:00', done: [16, 20], priority: 'baja', category: 'Trabajo' },
  ];

  const historyTasks: Task[] = historySeed.map((h) =>
    baseTask({
      id: h.id,
      title: h.title,
      notes: h.notes,
      priority: h.priority,
      category: h.category,
      tags: h.tags ?? [],
      goalId: h.goalId ?? null,
      milestoneId: h.milestoneId ?? null,
      dueDate: day(h.offset),
      dueTime: h.dueTime,
      status: 'done',
      completedAt: stamp(h.offset, h.done[0], h.done[1]),
      createdAt: stamp(h.offset - 1, 9, 0),
      updatedAt: stamp(h.offset, h.done[0], h.done[1]),
    }),
  );

  const tasks: Task[] = [...todayTasks, ...upcoming, ...inbox, ...historyTasks, ...seriesPast];

  const raw: MomentumState = {
    version: 1,
    tasks,
    habits,
    goals,
    series,
    settings: { name: '', theme: 'system' },
    seeded: true,
  };

  return reconcileState(ensureSeriesInstances(raw, today, now), now);
}
