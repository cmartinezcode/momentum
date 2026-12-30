import { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Flame,
  Minus,
  PieChart,
  Repeat,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { formatShortDate } from '../lib/date';
import { focusScore, statsForPeriod, weekdayHighlight, type StatsPeriod } from '../lib/stats';
import { useApp } from '../lib/store';
import { HORIZON_LABEL } from '../lib/types';
import EmptyState from '../components/EmptyState';
import ViewHeader from '../components/ViewHeader';

const PERIODS: { value: StatsPeriod; label: string }[] = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
];

const CATEGORY_COLORS = ['#69449E', '#39724F', '#C48A2C', '#C56B87', '#4F7FBF', '#8A78A8'];

export default function StatsView() {
  const { state, today, ui } = useApp();
  const [period, setPeriod] = useState<StatsPeriod>('week');

  const stats = useMemo(() => statsForPeriod(state, today, period), [state, today, period]);
  const weekday = useMemo(() => weekdayHighlight(state, today), [state, today]);

  const maxCount = Math.max(1, ...stats.buckets.map((b) => b.count));
  const focus = focusScore(stats);
  const delta = stats.deltaPct;
  const hasActivity = stats.completed > 0 || stats.prevCompleted > 0;

  let deltaText = '';
  if (stats.completed === 0 && stats.prevCompleted === 0) deltaText = 'Sin actividad todavía en este periodo';
  else if (delta === null) deltaText = `Primer periodo con actividad · antes ${stats.prevCompleted}`;
  else if (delta === 0) deltaText = `Igual que el periodo anterior (${stats.prevCompleted})`;
  else if (delta > 0) deltaText = `+${delta}% frente a los ${stats.prevCompleted} anteriores`;
  else deltaText = `${delta}% frente a los ${stats.prevCompleted} anteriores`;

  const DeltaIcon = delta != null && delta < 0 ? TrendingDown : delta === 0 ? Minus : TrendingUp;

  let angle = 0;
  const donutStops = stats.categories.map((slice, index) => {
    const start = angle;
    angle += (slice.count / Math.max(1, stats.completed)) * 100;
    return `${CATEGORY_COLORS[index % CATEGORY_COLORS.length]} ${start}% ${angle}%`;
  });
  const donutStyle = { background: donutStops.length ? `conic-gradient(${donutStops.join(', ')})` : 'var(--surface-soft)' };

  return (
    <div className="view stats-view">
      <ViewHeader
        eyebrow="Tu evolución, sin presión"
        title="Estadísticas"
        subtitle="Una mirada tranquila a lo que ya has hecho. Sirve para ajustar el rumbo, no para exigirte más."
      >
        <div className="view-switch" role="group" aria-label="Periodo de las estadísticas">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              className={`view-switch-btn ${period === p.value ? 'is-active' : ''}`}
              aria-pressed={period === p.value}
              onClick={() => setPeriod(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </ViewHeader>

      <div className="stats-period-line">
        <CalendarDays size={14} aria-hidden="true" />
        <span>
          {formatShortDate(stats.start, today)} – {formatShortDate(stats.end, today)} · últimos {stats.days} días
        </span>
        {stats.bestDay && (
          <span className="stats-period-best">
            <Trophy size={13} aria-hidden="true" /> Mejor día: {formatShortDate(stats.bestDay.date, today)} ({stats.bestDay.count}{' '}
            {stats.bestDay.count === 1 ? 'tarea' : 'tareas'})
          </span>
        )}
      </div>

      <div className="stats-kpis">
        <article className="kpi-card card kpi-primary">
          <div className="kpi-head">
            <span className="kpi-icon" aria-hidden="true">
              <CheckCircle2 size={18} />
            </span>
            <span className="kpi-label">Tareas completadas</span>
          </div>
          <p className="kpi-value">{stats.completed}</p>
          <p className={`kpi-delta ${delta != null && delta > 0 ? 'is-up' : delta != null && delta < 0 ? 'is-down' : ''}`}>
            <DeltaIcon size={14} aria-hidden="true" /> {deltaText}
          </p>
        </article>

        <article className="kpi-card card kpi-green">
          <div className="kpi-head">
            <span className="kpi-icon" aria-hidden="true">
              <Activity size={18} />
            </span>
            <span className="kpi-label">Días con avance</span>
          </div>
          <p className="kpi-value">
            {stats.activeDays}
            <small> / {stats.days}</small>
          </p>
          <p className="kpi-delta">
            <Sparkles size={14} aria-hidden="true" />
            {stats.activeDays > 0 ? `${focus} tareas por día activo de media` : 'Completa una tarea para empezar tu racha'}
          </p>
        </article>

        <article className="kpi-card card kpi-amber">
          <div className="kpi-head">
            <span className="kpi-icon" aria-hidden="true">
              <Flame size={18} />
            </span>
            <span className="kpi-label">Hábitos cumplidos</span>
          </div>
          <p className="kpi-value">
            {stats.habits.pct}
            <small>%</small>
          </p>
          <p className="kpi-delta">
            <Repeat size={14} aria-hidden="true" />
            {stats.habits.scheduled > 0
              ? `${stats.habits.done} de ${stats.habits.scheduled} marcas posibles`
              : 'Sin hábitos programados en este periodo'}
          </p>
        </article>

        <article className="kpi-card card kpi-lavender">
          <div className="kpi-head">
            <span className="kpi-icon" aria-hidden="true">
              <Target size={18} />
            </span>
            <span className="kpi-label">Progreso de metas</span>
          </div>
          <p className="kpi-value">
            {stats.goals.avgProgress}
            <small>%</small>
          </p>
          <p className="kpi-delta">
            <Target size={14} aria-hidden="true" />
            {stats.goals.active} en curso · {stats.goals.completed} completadas
            {stats.goals.completedInPeriod > 0 ? ` · ${stats.goals.completedInPeriod} este periodo` : ''}
          </p>
        </article>
      </div>

      <div className="stats-grid">
        <section className="panel stats-chart-panel" aria-labelledby="stats-chart-title">
          <header className="section-head">
            <div>
              <p className="section-eyebrow">Tareas completadas por día</p>
              <h2 id="stats-chart-title" className="section-title">
                <BarChart3 size={18} aria-hidden="true" /> Tu ritmo {period === 'week' ? 'semanal' : 'mensual'}
              </h2>
            </div>
            <div className="chart-legend">
              <span>
                <i className="legend-swatch is-normal" /> Completadas
              </span>
              <span>
                <i className="legend-swatch is-today" /> Hoy
              </span>
            </div>
          </header>

          {!hasActivity ? (
            <div className="chart-empty">
              <BarChart3 size={26} aria-hidden="true" />
              <p>Aún no hay tareas completadas en este periodo.</p>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => ui.navigate('tareas')}>
                Ver mis tareas
              </button>
            </div>
          ) : (
            <div
              className={`chart-bars chart-${period}`}
              role="img"
              aria-label={`Gráfico de tareas completadas por día. Total: ${stats.completed} tareas en ${stats.days} días.`}
            >
              {stats.buckets.map((bucket, index) => {
                const heightPct = bucket.count > 0 ? Math.max(9, Math.round((bucket.count / maxCount) * 100)) : 0;
                const label =
                  period === 'week'
                    ? bucket.shortLabel
                    : index % 5 === 0 || index === stats.buckets.length - 1
                      ? bucket.shortLabel
                      : '';
                return (
                  <div
                    key={bucket.date}
                    className={`chart-col ${bucket.isToday ? 'is-today' : ''} ${bucket.count === 0 ? 'is-zero' : ''}`}
                    title={`${formatShortDate(bucket.date, today)}: ${bucket.count} ${bucket.count === 1 ? 'tarea completada' : 'tareas completadas'}`}
                  >
                    <div className="chart-bar-area">
                      {bucket.count > 0 && bucket.count === maxCount && <span className="chart-peak">{bucket.count}</span>}
                      <span className="chart-bar" style={{ height: bucket.count > 0 ? `${heightPct}%` : '3px' }} />
                    </div>
                    <span className="chart-label">{label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="stats-insights">
            <div className="stats-insight">
              <span className="stats-insight-icon" aria-hidden="true">
                <Trophy size={16} />
              </span>
              <div>
                <p className="stats-insight-label">Mejor día del periodo</p>
                <p className="stats-insight-value">
                  {stats.bestDay
                    ? `${formatShortDate(stats.bestDay.date, today)} · ${stats.bestDay.count} ${stats.bestDay.count === 1 ? 'tarea' : 'tareas'}`
                    : 'Todavía sin datos'}
                </p>
              </div>
            </div>
            <div className="stats-insight">
              <span className="stats-insight-icon" aria-hidden="true">
                <Sparkles size={16} />
              </span>
              <div>
                <p className="stats-insight-label">Tu día más productivo</p>
                <p className="stats-insight-value">
                  {weekday ? `${weekday.day.charAt(0).toUpperCase()}${weekday.day.slice(1)} · ${weekday.count} tareas en 8 semanas` : 'Todavía sin datos'}
                </p>
              </div>
            </div>
            <div className="stats-insight">
              <span className="stats-insight-icon" aria-hidden="true">
                <Activity size={16} />
              </span>
              <div>
                <p className="stats-insight-label">Foco medio</p>
                <p className="stats-insight-value">
                  {focus > 0 ? `${focus} tareas por día con actividad` : 'Sin actividad en el periodo'}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="panel stats-donut-panel" aria-labelledby="stats-donut-title">
          <header className="section-head">
            <div>
              <p className="section-eyebrow">En qué invertiste tu foco</p>
              <h2 id="stats-donut-title" className="section-title">
                <PieChart size={18} aria-hidden="true" /> Por categoría
              </h2>
            </div>
          </header>
          {stats.categories.length === 0 ? (
            <div className="chart-empty chart-empty-sm">
              <PieChart size={24} aria-hidden="true" />
              <p>Cuando completes tareas verás aquí cómo se reparten por categoría.</p>
            </div>
          ) : (
            <div className="donut-layout">
              <div className="donut" style={donutStyle} role="img" aria-label={`Distribución por categoría de ${stats.completed} tareas completadas`}>
                <div className="donut-hole">
                  <strong>{stats.completed}</strong>
                  <span>{stats.completed === 1 ? 'tarea' : 'tareas'}</span>
                </div>
              </div>
              <ul className="donut-legend">
                {stats.categories.map((slice, index) => (
                  <li key={slice.name}>
                    <span className="donut-dot" style={{ background: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }} aria-hidden="true" />
                    <span className="donut-name">{slice.name}</span>
                    <span className="donut-count">{slice.count}</span>
                    <span className="donut-pct">{slice.pct}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="panel stats-habits-panel" aria-labelledby="stats-habits-title">
          <header className="section-head">
            <div>
              <p className="section-eyebrow">Pequeños rituales</p>
              <h2 id="stats-habits-title" className="section-title">
                <Repeat size={18} aria-hidden="true" /> Consistencia en hábitos
              </h2>
            </div>
            <span className="section-badge">{stats.habits.pct}% global</span>
          </header>
          {stats.habits.rows.length === 0 ? (
            <div className="inline-empty">
              <Sparkles size={18} aria-hidden="true" />
              <div>
                <p className="inline-empty-title">Aún no tienes hábitos en seguimiento</p>
                <p className="inline-empty-desc">Crea uno pequeño y constancia se encargará del resto.</p>
              </div>
            </div>
          ) : (
            <ul className="habit-stat-list">
              {stats.habits.rows.map((row) => (
                <li key={row.habit.id}>
                  <div className="habit-stat-head">
                    <span className={`habit-stat-dot color-${row.habit.color}`} aria-hidden="true" />
                    <span className="habit-stat-name">{row.habit.name}</span>
                    {row.streak > 0 && (
                      <span className="habit-stat-streak" title="Racha actual">
                        <Flame size={12} aria-hidden="true" /> {row.streak}
                      </span>
                    )}
                    <span className="habit-stat-numbers">
                      {row.done}/{row.scheduled} · {row.pct}%
                    </span>
                  </div>
                  <div className="bar bar-thin" aria-hidden="true">
                    <span style={{ width: `${row.pct}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel stats-goals-panel" aria-labelledby="stats-goals-title">
          <header className="section-head">
            <div>
              <p className="section-eyebrow">Lo que estás construyendo</p>
              <h2 id="stats-goals-title" className="section-title">
                <Target size={18} aria-hidden="true" /> Avance de tus metas
              </h2>
            </div>
            <a className="text-link text-link-sm" href="#/metas">
              Ver metas
            </a>
          </header>
          {stats.goals.items.length === 0 ? (
            <EmptyState
              compact
              icon={Target}
              title="Sin metas todavía"
              description="Define una meta y vincúlala a tus tareas para ver tu progreso aquí."
              action={
                <button type="button" className="btn btn-primary btn-sm" onClick={() => ui.openGoalForm()}>
                  Nueva meta
                </button>
              }
            />
          ) : (
            <ul className="goal-stat-list">
              {stats.goals.items.map(({ goal, breakdown }) => (
                <li key={goal.id} className={`color-${goal.color}`}>
                  <div className="goal-stat-head">
                    <a href={`#/metas/${goal.id}`} className="goal-stat-name">
                      {goal.title}
                    </a>
                    <span className="goal-stat-pct">{breakdown.pct}%</span>
                  </div>
                  <div className="goal-stat-meta">
                    <span>
                      {goal.category} · {HORIZON_LABEL[goal.horizon]}
                    </span>
                    <span className={goal.status === 'done' ? 'goal-stat-done' : ''}>
                      {goal.status === 'done' ? 'Completada' : `${breakdown.units.filter((u) => u.done).length}/${breakdown.units.length} pasos`}
                    </span>
                  </div>
                  <div className="bar bar-thin" aria-hidden="true">
                    <span style={{ width: `${breakdown.pct}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
